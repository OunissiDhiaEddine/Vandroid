package io.github.ounissidhiaeddine.vandroid

import android.annotation.SuppressLint
import android.content.Context
import android.view.View
import android.webkit.WebView

@SuppressLint("ViewConstructor")
class Page(context: Context) : WebView(context) {
    //chromium pauses videos once the window isn't visible, so it isn't told when they should keep playing
    var staysVisible = false

    init {
        //webview can give a video its own surface, which sometimes stays black until something is drawn over it.
        //it never does that inside of a hardware layer
        setLayerType(View.LAYER_TYPE_HARDWARE, null)

        setBackgroundColor(context.getColor(R.color.background))
        isVerticalScrollBarEnabled = false
        isHorizontalScrollBarEnabled = false
        overScrollMode = View.OVER_SCROLL_NEVER
        isLongClickable = false
        setOnLongClickListener { true }
    }

    override fun onWindowVisibilityChanged(visibility: Int) {
        super.onWindowVisibilityChanged(if (staysVisible) View.VISIBLE else visibility)
    }
}
