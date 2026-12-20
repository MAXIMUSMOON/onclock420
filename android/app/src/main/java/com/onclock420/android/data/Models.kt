package com.onclock420.android.data

import java.util.UUID

enum class Zone { store, drive }

enum class SegmentSource { gps, manual, pinned }

enum class Filing(val label: String) {
    single("Single"),
    married("Married filing jointly"),
    hoh("Head of household"),
}

enum class GpsStatus { idle, searching, watching, denied, unavailable }

data class Segment(
    val id: String,
    val zone: Zone,
    val start: Double,
    val end: Double?,
    val source: SegmentSource,
    val overtime: Boolean? = null,
) {
    val isOpen: Boolean get() = end == null
    val isOvertime: Boolean get() = overtime == true
}

data class Shift(
    val id: String,
    val segments: List<Segment>,
    val overtimeAt: Double? = null,
)

data class CashEntry(
    val id: String,
    val date: String,
    val amount: Double,
    val note: String,
)

data class Fence(
    val lat: Double,
    val lng: Double,
    val radiusM: Double,
    val label: String,
)

data class Settings(
    val storeRate: Double = 10.0,
    val driveRate: Double = 5.0,
    val fence: Fence? = StoreDefaults.workFence,
    val filing: Filing = Filing.single,
    val otherIncome: Double = 0.0,
    val dismissedPin: Boolean = true,
)

data class GpsFix(
    val status: GpsStatus = GpsStatus.idle,
    val lat: Double? = null,
    val lng: Double? = null,
    val accuracy: Double? = null,
    val distanceM: Double? = null,
    val lastFixAt: Double? = null,
)

data class SavedRecords(
    val name: String = "",
    val settings: Settings = StoreDefaults.settings,
    val shifts: List<Shift> = emptyList(),
    val cash: List<CashEntry> = emptyList(),
    val override: Zone? = null,
)

object StoreDefaults {
    const val radiusM = 150.0 / 3.28084
    const val minRadiusFt = 10.0
    const val maxRadiusFt = 300.0
    val workFence = Fence(
        lat = 32.49823191113675,
        lng = -93.69295276884927,
        radiusM = radiusM,
        label = "Work",
    )
    val settings = Settings()
}

fun uid(): String = UUID.randomUUID().toString()

fun nowMs(): Double = System.currentTimeMillis().toDouble()

fun openShift(shifts: List<Shift>): Shift? =
    shifts.firstOrNull { shift -> shift.segments.any { it.end == null } }

fun openSegment(shift: Shift?): Segment? =
    shift?.segments?.firstOrNull { it.end == null }

fun cleanName(value: String): String {
    val trimmed = value.filter { it.code >= 32 }.trim().replace(Regex("\\s+"), " ")
    return trimmed.take(40)
}

fun saneRate(value: Double, fallback: Double): Double {
    if (!value.isFinite() || value < 0 || value > 500) return fallback
    return kotlin.math.round(value * 100.0) / 100.0
}

fun clampRadiusM(meters: Double): Double {
    if (!meters.isFinite()) return StoreDefaults.radiusM
    val minM = StoreDefaults.minRadiusFt / 3.28084
    val maxM = StoreDefaults.maxRadiusFt / 3.28084
    return meters.coerceIn(minM, maxM)
}
