package io.github.ounissidhiaeddine.vandroid

import android.content.Context
import android.content.Intent
import android.media.MediaCodecList
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import android.provider.Settings
import android.util.DisplayMetrics
import android.util.Log
import android.view.InputDevice
import android.webkit.JavascriptInterface
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** What the page can ask of android, used by web/src/native.js. Everything here is called from background threads. */
class Bridge(private val activity: MainActivity) {
    private val preferences = activity.getSharedPreferences("vandroid", Context.MODE_PRIVATE)
    private val userstyles = File(activity.filesDir, "userstyles")
    private val executor = Executors.newCachedThreadPool()

    @Volatile var deeplink: String? = null
    @Volatile var dial: Dial? = null

    @JavascriptInterface
    fun info(): String {
        val display = DisplayMetrics().also {
            @Suppress("DEPRECATION")
            activity.windowManager.defaultDisplay.getRealMetrics(it)
        }

        return JSONObject()
            .put("version", BuildConfig.VERSION_NAME)
            .put("deviceName", Settings.Global.getString(activity.contentResolver, Settings.Global.DEVICE_NAME) ?: Build.MODEL)
            .put("androidVersion", Build.VERSION.RELEASE)
            .put("webViewVersion", WebViewCompat.getCurrentWebViewPackage(activity)?.versionName)
            .put("deeplink", deeplink)
            .put("display", JSONArray(listOf(maxOf(display.widthPixels, display.heightPixels), minOf(display.widthPixels, display.heightPixels))))
            .put("hardwareCodecs", JSONArray(hardwareCodecs()))
            .put("hasGamepad", InputDevice.getDeviceIds().any { InputDevice.getDevice(it)?.supportsSource(InputDevice.SOURCE_GAMEPAD) == true })
            .toString()
            .also { deeplink = null } //a reload shouldn't open it again
    }

    @JavascriptInterface
    fun readConfig() = preferences.getString("config", null) ?: "{}"

    @JavascriptInterface
    fun writeConfig(config: String) = preferences.edit().putString("config", config).apply()

    @JavascriptInterface
    fun setPlayback(playing: Boolean, background: Boolean) = activity.runOnUiThread { activity.setPlayback(playing, background) }

    @JavascriptInterface
    fun exit() = activity.runOnUiThread { activity.finishAndRemoveTask() }

    @JavascriptInterface
    fun invoke(id: Int, method: String, args: String) {
        executor.execute {
            val (error, value) = try {
                null to (call(method, JSONObject(args)) ?: "null")
            } catch (e: Exception) {
                Log.w("Vandroid", "$method failed", e)
                e.toString() to "null"
            }

            activity.runOnUiThread { activity.resolve(id, error, value) }
        }
    }

    //returns json
    private fun call(method: String, args: JSONObject): String? {
        when (method) {
            "fetch" -> return fetch(args.getString("url"))
            "open-url" -> openUrl(args.getString("url"))
            "get-userstyles" -> return getUserstyles()
            "add-userstyles" -> activity.runOnUiThread(::pickUserstyles)
            "remove-userstyles" -> {
                val names = args.getJSONArray("filenames")
                for (i in 0 until names.length()) File(userstyles, File(names.getString(i)).name).delete()
                userstylesChanged()
            }
            "dial-start" -> activity.runOnUiThread {
                dial?.stop()
                dial = Dial(activity, args.getString("uuid")).also { it.start() }
            }
            "dial-respond" -> dial?.respond(args)
            else -> throw IllegalArgumentException("unknown method")
        }

        return null
    }

    fun destroy() {
        executor.shutdownNow()
    }

    private fun hardwareCodecs(): List<String> {
        val types = MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos
            .filter { !it.isEncoder && if (Build.VERSION.SDK_INT >= 29) it.isHardwareAccelerated else !it.name.startsWith("OMX.google.") }
            .flatMap { it.supportedTypes.asList() }

        return buildList {
            if ("video/av01" in types) add("av1")
            if ("video/x-vnd.on2.vp9" in types) add("vp9")
        }
    }

    private fun openUrl(url: String) {
        val uri = Uri.parse(url)
        require(uri.scheme == "https")
        activity.startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
    }

    //network

    private fun connect(url: String) = (URL(url).openConnection() as HttpURLConnection).apply {
        connectTimeout = TIMEOUT
        readTimeout = TIMEOUT
        setRequestProperty("User-Agent", "Vandroid/${BuildConfig.VERSION_NAME}")
    }

    private fun fetch(url: String): String {
        val uri = Uri.parse(url)
        require(uri.scheme == "https" && uri.host in API_HOSTS)

        val connection = connect(url)
        try {
            val status = connection.responseCode
            val stream = if (status < 400) connection.inputStream else connection.errorStream
            return JSONObject()
                .put("status", status)
                .put("body", stream?.bufferedReader()?.use { it.readText() }.orEmpty())
                .toString()
        } finally {
            connection.disconnect()
        }
    }

    /** Answers a request made by the page, or returns null to let it go through. */
    fun intercept(url: Uri): WebResourceResponse? {
        if (url.host == "csp.withgoogle.com") return WebResourceResponse(null, null, null) //only used to report violations
        if (url.host != "i.ytimg.com" || url.pathSegments.firstOrNull() != "vandroid-dearrow") return null

        val id = Uri.encode(url.lastPathSegment)
        return getImage("https://dearrow-thumb.ajay.app/api/v1/getThumbnail?videoID=$id")
            ?: getImage("https://i.ytimg.com/vi/$id/hqdefault.jpg") //it doesn't have one for every video
    }

    private fun getImage(url: String): WebResourceResponse? = try {
        val connection = connect(url)
        val type = connection.contentType.orEmpty()
        if (connection.responseCode == 200 && type.startsWith("image/")) {
            WebResourceResponse(type, null, 200, "OK", mapOf("Cache-Control" to "max-age=3600"), connection.inputStream)
        } else {
            connection.disconnect()
            null
        }
    } catch (e: IOException) {
        null
    }

    //userstyles

    private fun userstylesChanged() = activity.runOnUiThread { activity.emit("userstyles-changed") }

    private fun getUserstyles(): String {
        val styles = JSONArray()
        for (file in userstyles.listFiles().orEmpty().sorted()) {
            styles.put(JSONObject().put("filename", file.name).put("css", file.readText()))
        }

        return styles.toString()
    }

    private fun pickUserstyles() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*") //file managers don't agree on the type of .css files
            .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)

        @Suppress("DEPRECATION")
        activity.startActivityForResult(intent, MainActivity.REQUEST_USERSTYLES)
    }

    fun importUserstyles(result: Intent) {
        val clip = result.clipData
        val uris = if (clip != null) List(clip.itemCount) { clip.getItemAt(it).uri } else listOfNotNull(result.data)

        executor.execute {
            userstyles.mkdirs()

            for (uri in uris) {
                try {
                    val name = activity.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
                        ?.use { if (it.moveToFirst()) it.getString(0) else null }
                        ?.let { File(it).name }
                    if (name == null || !name.endsWith(".css", ignoreCase = true)) continue

                    activity.contentResolver.openInputStream(uri)?.use { input ->
                        File(userstyles, name).outputStream().use(input::copyTo)
                    }
                } catch (e: IOException) {
                    Log.w("Vandroid", "failed to add a userstyle", e)
                }
            }

            userstylesChanged()
        }
    }

    private companion object {
        const val TIMEOUT = 4000
        val API_HOSTS = setOf("sponsor.ajay.app", "returnyoutubedislikeapi.com", "api.github.com")
    }
}
