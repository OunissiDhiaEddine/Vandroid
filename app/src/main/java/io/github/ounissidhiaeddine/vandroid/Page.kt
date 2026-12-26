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
