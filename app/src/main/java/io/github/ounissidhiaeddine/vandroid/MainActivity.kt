package io.github.ounissidhiaeddine.vandroid

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

class MainActivity : Activity() {
    private lateinit var root: FrameLayout
    private lateinit var bridge: Bridge
    private var page: Page? = null
    private var pendingMicrophone: PermissionRequest? = null

    private val gamepad = Gamepad { button, down, system ->
        if (page != null) {
            emit("button", "[$button,$down,$system]")
        } else if (down) {
            if (system) finish() else load()
        }
    }

    private var started = false
    private var crashedInBackground = false
    private var playing = false
    private val stopPlaybackService = Runnable { PlaybackService.stop() }
    private var playInBackground = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        root = FrameLayout(this)
        setContentView(root)

        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes.layoutInDisplayCutoutMode = if (Build.VERSION.SDK_INT >= 30) {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            } else {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }

        bridge = Bridge(this)
        bridge.deeplink = getDeeplink(intent)
        load()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val deeplink = getDeeplink(intent) ?: return

        val page = page
        if (page == null) {
            bridge.deeplink = deeplink
            return
        }

        page.evaluateJavascript("!!window.__vandroid") { ready ->
            if (ready == "true") emit("deeplink", JSONObject.quote(deeplink)) else bridge.deeplink = deeplink //still loading, so it'll be read from there
        }
    }

    override fun onStart() {
        super.onStart()
        started = true

        if (crashedInBackground) load()
        page?.onResume()
        page?.resumeTimers()
        bridge.dial?.start()
    }

    override fun onResume() {
        super.onResume()
        PlaybackService.stop()
    }

    //android only lets this start while the app is still visible, so onStop would be too late
    override fun onPause() {
        super.onPause()
        if (playing && playInBackground) PlaybackService.start(this)
    }

    override fun onStop() {
        super.onStop()
        started = false
        bridge.dial?.stop()
        CookieManager.getInstance().flush()

        if (playing && playInBackground) return

        //the page pauses the video itself, then everything is frozen until the app is opened again
        emit("blur") {
            if (started) return@emit
            page?.onPause()
            page?.pauseTimers()
        }
    }

    override fun onDestroy() {
        root.removeCallbacks(stopPlaybackService)
        PlaybackService.stop()
        bridge.destroy()
        removePage()
        super.onDestroy()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars() else gamepad.releaseAll()
    }

    override fun dispatchKeyEvent(event: KeyEvent) = gamepad.onKey(event) || super.dispatchKeyEvent(event)

    override fun dispatchGenericMotionEvent(event: MotionEvent) = gamepad.onMotion(event) || super.dispatchGenericMotionEvent(event)

    @Deprecated("there's no replacement without androidx.activity")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_USERSTYLES && resultCode == RESULT_OK && data != null) bridge.importUserstyles(data)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, grantResults: IntArray) {
        if (requestCode != REQUEST_MICROPHONE) return

        val request = pendingMicrophone ?: return
        pendingMicrophone = null
        if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) request.grant(MICROPHONE) else request.deny()
    }

    fun setPlayback(playing: Boolean, background: Boolean) {
        this.playing = playing
        playInBackground = background
        page?.staysVisible = playing && background
        root.keepScreenOn = playing

        //the next video can take a moment to start, and the service can't be started again from the background
        root.removeCallbacks(stopPlaybackService)
        if (!playing) root.postDelayed(stopPlaybackService, 60_000)
    }

    //sends an event to web/src/native.js, data is json
    fun emit(event: String, data: String = "null", then: () -> Unit = {}) {
        val page = page ?: return then()
        page.evaluateJavascript("window.__vandroid?.emit('$event',$data)") { then() }
    }

    fun resolve(id: Int, error: String?, value: String) {
        page?.evaluateJavascript("window.__vandroid?.resolve($id,${error?.let(JSONObject::quote)},$value)", null)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun load() {
        removePage()
        crashedInBackground = false

        if (WebViewCompat.getCurrentWebViewPackage(this) == null || !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            showMessage(R.string.webview_outdated)
            return
        }

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        val page = Page(this)
        this.page = page

        page.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            useWideViewPort = true //together these scale the page's 1080p layout (viewport.js) to the display
            loadWithOverviewMode = true
            textZoom = 100
            allowFileAccess = false
            allowContentAccess = false
            userAgentString = UserAgent.string
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)) {
            WebSettingsCompat.setUserAgentMetadata(page.settings, UserAgent.metadata)
        }

        page.webViewClient = PageClient()
        page.webChromeClient = PageChromeClient()
        page.addJavascriptInterface(bridge, "VandroidNative")

        val script = assets.open("vandroid.js").bufferedReader().use { it.readText() }
        WebViewCompat.addDocumentStartJavaScript(page, script, setOf(ORIGIN))

        root.removeAllViews()
        root.addView(page)
        page.requestFocus()
        page.loadUrl("$ORIGIN/tv")
    }

    private fun removePage() {
        val page = page ?: return
        this.page = null
        bridge.dial?.stop()
        bridge.dial = null
        setPlayback(playing = false, background = false)
        root.removeView(page)
        page.destroy()
    }

    private fun showMessage(text: Int) {
        root.removeAllViews()
        root.addView(TextView(this).apply {
            setText(text)
            textSize = 20f
            gravity = Gravity.CENTER
            setOnClickListener { load() }
        })
    }

    private fun hideSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.apply {
                systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                hide(WindowInsets.Type.systemBars())
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }
    }

    //from an opened or shared link, which can have other text around it
    private fun getDeeplink(intent: Intent): String? = when (intent.action) {
        Intent.ACTION_VIEW -> intent.dataString
        Intent.ACTION_SEND -> intent.getStringExtra(Intent.EXTRA_TEXT)?.let { Regex("https?://\\S+").find(it)?.value }
        else -> null
    }

    private inner class PageClient : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val host = request.url.host.orEmpty()
            return request.isForMainFrame && host != "youtube.com" && !host.endsWith(".youtube.com")
        }

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = bridge.intercept(request.url)

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) fail(error.description)
        }

        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (request.isForMainFrame) fail("HTTP ${response.statusCode}")
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            if (view !== page) return true

            //it crashed, or the system needed the memory. in that case it can wait until the app is opened again
            if (started) load() else {
                removePage()
                crashedInBackground = true
            }

            return true
        }

        private fun fail(reason: CharSequence) {
            Log.w("Vandroid", "Couldn't load YouTube: $reason")

            root.post {
                removePage()
                showMessage(R.string.load_failed)
            }
        }
    }

    private inner class PageChromeClient : WebChromeClient() {
        override fun getDefaultVideoPoster(): Bitmap = Bitmap.createBitmap(1, 1, Bitmap.Config.ALPHA_8) //instead of a gray play icon

        override fun onConsoleMessage(message: ConsoleMessage) = !BuildConfig.DEBUG

        override fun onPermissionRequest(request: PermissionRequest) {
            if (request.origin.toString().trimEnd('/') != ORIGIN || !request.resources.contentEquals(MICROPHONE)) {
                request.deny()
            } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                request.grant(MICROPHONE)
            } else {
                pendingMicrophone?.deny()
                pendingMicrophone = request
                requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQUEST_MICROPHONE)
            }
        }
    }

    companion object {
        const val ORIGIN = "https://www.youtube.com"
        const val REQUEST_USERSTYLES = 1
        private const val REQUEST_MICROPHONE = 2
        private val MICROPHONE = arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
    }
}
