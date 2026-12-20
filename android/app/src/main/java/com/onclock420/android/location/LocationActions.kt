package com.onclock420.android.location

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.GpsStatus

object LocationActions {
    fun hasFine(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun hasBackground(context: Context): Boolean {
        if (!hasFine(context)) return false
        if (Build.VERSION.SDK_INT < 29) return true
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
    }

    fun refreshAuth(context: Context) {
        val store = OnClockApp.instance.store
        store.setAuthLabel(
            when {
                hasBackground(context) -> "always"
                hasFine(context) -> "whenInUse"
                else -> "denied"
            },
        )
    }

    fun requestCurrent(context: Context, done: (android.location.Location?) -> Unit) {
        val store = OnClockApp.instance.store
        if (!hasFine(context)) {
            store.setGpsStatus(GpsStatus.denied)
            done(null)
            return
        }
        store.setGpsStatus(GpsStatus.searching)
        try {
            LocationServices.getFusedLocationProviderClient(context)
                .getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null)
                .addOnSuccessListener { location ->
                    if (location != null) {
                        val fence = store.records.settings.fence
                        val distance = fence?.let {
                            com.onclock420.android.logic.Geo.haversine(location.latitude, location.longitude, it.lat, it.lng)
                        }
                        store.setGpsFix(
                            location.latitude,
                            location.longitude,
                            location.accuracy.toDouble(),
                            distance,
                            System.currentTimeMillis().toDouble(),
                        )
                    }
                    done(location)
                }
                .addOnFailureListener { done(null) }
        } catch (_: SecurityException) {
            store.setGpsStatus(GpsStatus.denied)
            done(null)
        }
    }
}
