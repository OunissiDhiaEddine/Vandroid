package io.github.ounissidhiaeddine.vandroid

import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import kotlin.math.abs

/**
 * Turns controller input into button presses, numbered like the web's standard gamepad (which youtube uses).
 * The sticks are virtual buttons past those, see web/src/util/controller.js.
 *
 * Controllers report the d-pad and triggers as keys, axes, or both at once, so a button is down while either says so.
 */
class Gamepad(private val onButton: (button: Int, down: Boolean, system: Boolean) -> Unit) {
    private val keys = HashSet<Int>()
    private var axes = emptySet<Int>()

    fun onKey(event: KeyEvent): Boolean {
        val system = SYSTEM_KEYS[event.keyCode]
        if (system != null) {
            if (event.repeatCount == 0) onButton(system, event.action == KeyEvent.ACTION_DOWN, true)
            return true
        }

        val button = KEYS[event.keyCode] ?: return false
        if (button in DPAD && event.device?.keyboardType == InputDevice.KEYBOARD_TYPE_ALPHABETIC) return false //arrow keys on a keyboard

        val before = keys + axes
        if (event.action == KeyEvent.ACTION_DOWN) keys.add(button) else keys.remove(button)
        notify(before)
        return true
    }

    fun onMotion(event: MotionEvent): Boolean {
        if (!event.isFromSource(InputDevice.SOURCE_JOYSTICK) || event.action != MotionEvent.ACTION_MOVE) return false

        val before = keys + axes
        val current = HashSet<Int>()

        fun direction(x: Float, y: Float, first: Int) { //up, down, left, right
            if (abs(x) > abs(y)) {
                if (abs(x) > threshold(if (x < 0) first + 2 else first + 3)) current.add(if (x < 0) first + 2 else first + 3)
            } else {
                if (abs(y) > threshold(if (y < 0) first else first + 1)) current.add(if (y < 0) first else first + 1)
            }
        }

        fun trigger(button: Int, vararg candidates: Int) {
            if (candidates.maxOf(event::getAxisValue) > threshold(button)) current.add(button)
        }

        direction(event.getAxisValue(MotionEvent.AXIS_HAT_X), event.getAxisValue(MotionEvent.AXIS_HAT_Y), 12)
        direction(event.getAxisValue(MotionEvent.AXIS_X), event.getAxisValue(MotionEvent.AXIS_Y), 17)
        direction(event.getAxisValue(MotionEvent.AXIS_Z), event.getAxisValue(MotionEvent.AXIS_RZ), 21)
        trigger(6, MotionEvent.AXIS_LTRIGGER, MotionEvent.AXIS_BRAKE)
        trigger(7, MotionEvent.AXIS_RTRIGGER, MotionEvent.AXIS_GAS)

        axes = current
        notify(before)
        return true
    }

    fun releaseAll() {
        val before = keys + axes
        keys.clear()
        axes = emptySet()
        notify(before)
    }

    //a held direction is let go later than it's pressed, so a stick resting near the threshold doesn't flicker
    private fun threshold(button: Int) = if (button in axes) 0.4f else 0.55f

    private fun notify(before: Set<Int>) {
        val after = keys + axes
        for (button in before - after) onButton(button, false, false)
        for (button in after - before) onButton(button, true, false)
    }

    private companion object {
        val DPAD = 12..15

        val KEYS = mapOf(
            KeyEvent.KEYCODE_BUTTON_A to 0,
            KeyEvent.KEYCODE_BUTTON_B to 1,
            KeyEvent.KEYCODE_BUTTON_X to 2,
            KeyEvent.KEYCODE_BUTTON_Y to 3,
            KeyEvent.KEYCODE_BUTTON_L1 to 4,
            KeyEvent.KEYCODE_BUTTON_R1 to 5,
            KeyEvent.KEYCODE_BUTTON_L2 to 6,
            KeyEvent.KEYCODE_BUTTON_R2 to 7,
            KeyEvent.KEYCODE_BUTTON_SELECT to 8,
            KeyEvent.KEYCODE_BUTTON_START to 9,
            KeyEvent.KEYCODE_BUTTON_THUMBL to 10,
            KeyEvent.KEYCODE_BUTTON_THUMBR to 11,
            KeyEvent.KEYCODE_DPAD_UP to 12,
            KeyEvent.KEYCODE_DPAD_DOWN to 13,
            KeyEvent.KEYCODE_DPAD_LEFT to 14,
            KeyEvent.KEYCODE_DPAD_RIGHT to 15
        )

        //android's own back button and the middle of a tv remote, which aren't affected by swapping a and b
        val SYSTEM_KEYS = mapOf(
            KeyEvent.KEYCODE_DPAD_CENTER to 0,
            KeyEvent.KEYCODE_BACK to 1
        )
    }
}
