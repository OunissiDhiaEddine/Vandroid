package io.github.ounissidhiaeddine.vandroid

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.util.Log

/** Keeps android from freezing the app while it plays in the background, the page does the actual playing. */
class PlaybackService : Service() {
    override fun onBind(intent: Intent?) = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, getString(R.string.playing_in_background), NotificationManager.IMPORTANCE_LOW)
        )

        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        startForeground(1, Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.icon_monochrome)
            .setContentTitle("Vandroid")
            .setContentText(getString(R.string.playing_in_background))
            .setContentIntent(open)
            .build())

        instance = this
        if (!wanted) stopSelf()

        return START_NOT_STICKY
    }

    override fun onDestroy() {
        instance = null
    }

    override fun onTaskRemoved(rootIntent: Intent?) = stopSelf()

    companion object {
        private const val CHANNEL = "playback"

        private var instance: PlaybackService? = null
        private var wanted = false

        fun start(context: Context) {
            wanted = true

            try {
                context.startForegroundService(Intent(context, PlaybackService::class.java))
            } catch (e: IllegalStateException) { //not allowed anymore, since it's already in the background
                Log.w("Vandroid", "can't keep playing in the background", e)
            }
        }

        //android crashes the app if the service is stopped before it's in the foreground, so until then it's left to stop itself
        fun stop() {
            wanted = false
            instance?.stopSelf()
        }
    }
}
