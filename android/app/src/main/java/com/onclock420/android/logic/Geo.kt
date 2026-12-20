package com.onclock420.android.logic

import com.onclock420.android.data.StoreDefaults
import com.onclock420.android.data.Zone
import com.onclock420.android.data.clampRadiusM
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

object Geo {
    const val feetPerMeter = 3.28084

    fun haversine(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val radius = 6_371_000.0
        val p = Math.PI / 180
        val dLat = (lat2 - lat1) * p
        val dLon = (lon2 - lon1) * p
        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(lat1 * p) * cos(lat2 * p) * sin(dLon / 2) * sin(dLon / 2)
        return 2 * radius * asin(min(1.0, sqrt(a)))
    }

    fun classify(distanceM: Double, accuracy: Double, radiusM: Double): Zone? {
        val acc = if (accuracy.isFinite()) accuracy.coerceAtLeast(0.0) else radiusM
        if (distanceM + acc < radiusM * 0.95) return Zone.store
        if (distanceM - acc > radiusM * 1.08) return Zone.drive
        if (acc <= radiusM * 0.45) return if (distanceM <= radiusM) Zone.store else Zone.drive
        return null
    }

    fun radiusFeet(meters: Double): Int {
        val feet = (clampRadiusM(meters) * feetPerMeter).roundToInt()
        return feet.coerceIn(StoreDefaults.minRadiusFt.toInt(), StoreDefaults.maxRadiusFt.toInt())
    }

    fun feetToRadiusM(feet: Double): Double = clampRadiusM(feet / feetPerMeter)

    fun formatDistance(meters: Double): String {
        val feet = meters * feetPerMeter
        if (feet < 1000) return "${feet.roundToInt()} ft"
        val miles = meters / 1609.344
        if (miles < 10) return String.format("%.1f mi", miles)
        return "${miles.roundToInt()} mi"
    }

    fun formatRadius(meters: Double): String {
        val feet = (meters * feetPerMeter).roundToInt()
        return "${meters.roundToInt()} m · about $feet ft"
    }
}
