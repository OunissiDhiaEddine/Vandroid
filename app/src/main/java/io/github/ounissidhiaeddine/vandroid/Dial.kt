package io.github.ounissidhiaeddine.vandroid

import android.net.wifi.WifiManager
import android.os.Build
import android.util.Log
import org.json.JSONObject
import java.io.InputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.MulticastSocket
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.CompletableFuture
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

/**
 * DIAL, which is how the youtube app on phones finds tvs on the local network.
 * This answers its discovery broadcasts, and passes its http requests on to web/src/modules/h5vcc/dial.js.
 */
class Dial(private val activity: MainActivity, private val uuid: String) {
    private val responses = ConcurrentHashMap<Int, CompletableFuture<JSONObject>>()
    private val nextId = AtomicInteger()
    private var session: Session? = null

    //only runs while the app is open
    fun start() {
        if (session == null) session = Session()
    }

    fun stop() {
        session?.close()
        session = null
    }

    fun respond(response: JSONObject) {
        responses.remove(response.getInt("id"))?.complete(response)
    }

    private inner class Session {
        private val executor = Executors.newCachedThreadPool()
        private val server = ServerSocket()
        private val discovery = MulticastSocket(null as InetSocketAddress?)

        //wifi drops broadcasts to save power without this
        private val lock = activity.applicationContext.getSystemService(WifiManager::class.java)?.createMulticastLock("dial")

        @Volatile private var closed = false

        init {
            lock?.acquire()
            run("server", ::serve)
            run("discovery", ::discover)
        }

        fun close() {
            closed = true
            if (lock?.isHeld == true) lock.release()
            thread {
                server.close()
                discovery.close()
                executor.shutdownNow()
            }
        }

        private fun run(name: String, block: () -> Unit) = thread(name = "dial-$name", isDaemon = true) {
            try {
                block()
            } catch (e: Exception) {
                if (!closed) Log.w("Vandroid", "dial $name stopped", e)
            }
        }

        private fun serve() {
            server.bind(InetSocketAddress(0))
            while (true) {
                val socket = server.accept()
                executor.execute {
                    try {
                        socket.use(::handle)
                    } catch (e: Exception) {
                        Log.w("Vandroid", "dial request failed", e)
                    }
                }
            }
        }

        private fun handle(socket: Socket) {
            socket.soTimeout = 5000
            val input = socket.getInputStream().buffered()

            val (method, path) = readLine(input).split(" ")
            val headers = HashMap<String, String>()
            while (true) {
                val line = readLine(input)
                if (line.isEmpty()) break
                require(headers.size < 64)
                headers[line.substringBefore(":").lowercase()] = line.substringAfter(":").trim()
            }

            //only for devices on the same network, and the host check keeps websites from reaching it through dns rebinding
            val host = "${socket.localAddress.hostAddress}:${socket.localPort}"
            if (!isLocal(socket.inetAddress) || headers["host"] != host) return send(socket, 403)

            val length = headers["content-length"]?.toInt() ?: 0
            require(length in 0..102400)
            val body = ByteArray(length)
            var read = 0
            while (read < length) {
                val count = input.read(body, read, length - read)
                if (count < 0) return
                read += count
            }

            val id = nextId.incrementAndGet()
            val future = CompletableFuture<JSONObject>()
            responses[id] = future

            val request = JSONObject().put("id", id).put("method", method).put("path", path).put("host", host).put("body", String(body))
            activity.runOnUiThread { activity.emit("dial-request", request.toString()) }

            try {
                send(socket, future.get(5, TimeUnit.SECONDS))
            } finally {
                responses.remove(id)
            }
        }

        private fun send(socket: Socket, response: JSONObject) {
            val headers = response.getJSONArray("headers")
            send(socket, response.getInt("status"), List(headers.length()) {
                headers.getJSONArray(it).run { "${getString(0)}: ${getString(1)}" }
            }, response.getString("body").toByteArray())
        }

        private fun send(socket: Socket, status: Int, headers: List<String> = emptyList(), body: ByteArray = ByteArray(0)) {
            val lines = listOf("HTTP/1.1 $status ", "Server: $SERVER", "Content-Length: ${body.size}", "Connection: close") + headers
            val head = lines.joinToString("") { it.replace(Regex("[\r\n]"), "") + "\r\n" } + "\r\n"
            socket.getOutputStream().run {
                write(head.toByteArray() + body)
                flush()
            }
        }

        private fun discover() {
            discovery.reuseAddress = true
            discovery.bind(InetSocketAddress(PORT))

            val group = InetSocketAddress(InetAddress.getByName(ADDRESS), PORT)
            for (network in NetworkInterface.getNetworkInterfaces()) {
                if (!network.isUp || network.isLoopback || !network.supportsMulticast()) continue
                runCatching { discovery.joinGroup(group, network) }
            }

            val packet = DatagramPacket(ByteArray(2048), 2048)
            while (true) {
                packet.length = 2048
                discovery.receive(packet)

                val message = String(packet.data, 0, packet.length)
                if (!message.startsWith("M-SEARCH * ") || !isLocal(packet.address)) continue
                if (SERVICE !in message && "ssdp:all" !in message) continue

                //the address the other device can reach this one at
                val address = DatagramSocket().use {
                    it.connect(packet.socketAddress)
                    it.localAddress.hostAddress
                }

                val response = listOf(
                    "HTTP/1.1 200 OK",
                    "CACHE-CONTROL: max-age=1800",
                    "EXT: ",
                    "LOCATION: http://$address:${server.localPort}/",
                    "SERVER: Android/${Build.VERSION.RELEASE} UPnP/1.0 $SERVER",
                    "ST: $SERVICE",
                    "USN: uuid:$uuid::$SERVICE"
                ).joinToString("") { "$it\r\n" } + "\r\n"

                val bytes = response.toByteArray()
                discovery.send(DatagramPacket(bytes, bytes.size, packet.socketAddress))
            }
        }
    }

    private fun isLocal(address: InetAddress) = address.isSiteLocalAddress || address.isLinkLocalAddress || address.isLoopbackAddress

    private fun readLine(input: InputStream): String {
        val line = StringBuilder()
        while (true) {
            val char = input.read()
            if (char < 0 || char == '\n'.code) return line.toString().trimEnd('\r')
            require(line.length < 8192)
            line.append(char.toChar())
        }
    }

    private companion object {
        const val ADDRESS = "239.255.255.250"
        const val PORT = 1900
        const val SERVICE = "urn:dial-multiscreen-org:service:dial:1"
        const val SERVER = "Vandroid/${BuildConfig.VERSION_NAME}"
    }
}
