package com.onclock420.android.location

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.onclock420.android.MainActivity
import com.onclock420.android.OnClockApp
import com.onclock420.android.R
import com.onclock420.android.data.GpsStatus
import com.onclock420.android.data.ZoneCandidate
import com.onclock420.android.data.openShift

class ShiftLocationService : Service() {
    private val client by lazy { LocationServices.getFusedLocationProviderClient(this) }
    private var candidate: ZoneCandidate? = null
    private var watching = false

    private val callback = object : LocationCallback() {
        override fun onLocationResult(result: LocationResult) {
            val location = result.lastLocation ?: return
            handle(location)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val store = OnClockApp.instance.store
        if (openShift(store.records.shifts) == null && intent?.action != ACTION_FIX) {
            stopSelf()
            return START_NOT_STICKY
        }
        startInForeground()
        if (!hasFineLocation()) {
            store.setGpsStatus(GpsStatus.denied)
            store.setAuthLabel("denied")
            return START_STICKY
        }
        store.setAuthLabel(authLabel())
        startWatching()
        if (intent?.action == ACTION_FIX) requestOneFix()
        return START_STICKY
    }

    override fun onDestroy() {
        stopWatching()
        super.onDestroy()
    }

    private fun startWatching() {
        if (watching) return
        val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 5_000L)
            .setMinUpdateIntervalMillis(2_000L)
            .setMinUpdateDistanceMeters(15f)
            .setWaitForAccurateLocation(false)
            .build()
        try {
            client.requestLocationUpdates(request, callback, Looper.getMainLooper())
            watching = true
            OnClockApp.instance.store.setGpsStatus(GpsStatus.searching)
        } catch (_: SecurityException) {
            OnClockApp.instance.store.setGpsStatus(GpsStatus.denied)
        }
    }

    private fun stopWatching() {
        if (!watching) return
        client.removeLocationUpdates(callback)
        watching = false
        candidate = null
    }

    private fun requestOneFix() {
        try {
            client.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                .addOnSuccessListener { location ->
                    if (location != null) handle(location)
                    if (openShift(OnClockApp.instance.store.records.shifts) == null) stopSelf()
                }
        } catch (_: SecurityException) {
            OnClockApp.instance.store.setGpsStatus(GpsStatus.denied)
        }
    }

    private fun handle(location: Location) {
        val store = OnClockApp.instance.store
        store.load()
        candidate = store.considerGps(
            lat = location.latitude,
            lng = location.longitude,
            accuracy = location.accuracy.toDouble(),
            at = location.time.toDouble().let { if (it > 0) it else System.currentTimeMillis().toDouble() },
            candidate = candidate,
        )
        if (openShift(store.records.shifts) == null) {
            stopWatching()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
        }
    }

    private fun startInForeground() {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_ID,
                getString(R.string.tracking_channel),
                NotificationManager.IMPORTANCE_LOW,
            ),
        )
        val launch = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_clock)
            .setContentTitle(getString(R.string.tracking_title))
            .setContentText(getString(R.string.tracking_text))
            .setContentIntent(launch)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .build()
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTICE_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        } else {
            startForeground(NOTICE_ID, notification)
        }
    }

    private fun hasFineLocation(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun authLabel(): String {
        val fine = hasFineLocation()
        val background = if (Build.VERSION.SDK_INT >= 29) {
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
        } else {
            fine
        }
        return when {
            background -> "always"
            fine -> "whenInUse"
            else -> "denied"
        }
    }

    companion object {
        const val ACTION_SYNC = "com.onclock420.android.SYNC"
        const val ACTION_FIX = "com.onclock420.android.FIX"
        private const val CHANNEL_ID = "shift-location"
        private const val NOTICE_ID = 420

        fun start(context: Context) {
            val intent = Intent(context, ShiftLocationService::class.java).setAction(ACTION_SYNC)
            ContextCompat.startForegroundService(context, intent)
        }

        fun requestFix(context: Context) {
            val intent = Intent(context, ShiftLocationService::class.java).setAction(ACTION_FIX)
            ContextCompat.startForegroundService(context, intent)
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, ShiftLocationService::class.java))
        }

        fun sync(context: Context) {
            if (openShift(OnClockApp.instance.store.records.shifts) != null) start(context)
            else stop(context)
        }
    }
}
