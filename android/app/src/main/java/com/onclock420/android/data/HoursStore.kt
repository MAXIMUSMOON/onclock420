package com.onclock420.android.data

import android.content.Context
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Geo
import com.onclock420.android.logic.Pay
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round

class HoursStore(context: Context) {
    private val file = File(context.filesDir, "onclock-store.json")
    private val lock = Any()
    private val listeners = CopyOnWriteArrayList<() -> Unit>()

    @Volatile
    var records: SavedRecords = SavedRecords()
        private set

    @Volatile
    var gps: GpsFix = GpsFix()
        private set

    @Volatile
    var authLabel: String = "unknown"
        private set

    @Volatile
    var ready: Boolean = false
        private set

    fun addListener(listener: () -> Unit) {
        listeners.add(listener)
    }

    fun removeListener(listener: () -> Unit) {
        listeners.remove(listener)
    }

    fun load() {
        synchronized(lock) {
            if (file.exists()) {
                JsonRecords.decode(file.readText())?.let { records = sanitize(it) }
            }
        }
        notifyListeners()
    }

    fun markReady() {
        ready = true
        notifyListeners()
    }

    fun applyMigrated(migrated: SavedRecords) {
        synchronized(lock) {
            if (records.shifts.isEmpty() && records.cash.isEmpty()) {
                val kept = records.name
                records = sanitize(migrated)
                if (records.name.isEmpty() && kept.isNotEmpty()) {
                    records = records.copy(name = kept)
                }
                persistLocked()
            }
        }
        notifyListeners()
    }

    fun setName(value: String) = mutate { it.copy(name = cleanName(value)) }

    fun updateSettings(patch: (Settings) -> Settings) = mutate { current ->
        var next = patch(current.settings)
        next = next.copy(
            storeRate = saneRate(next.storeRate, 10.0),
            driveRate = saneRate(next.driveRate, 5.0),
            otherIncome = if (next.otherIncome.isFinite()) next.otherIncome.coerceIn(0.0, 2_000_000.0).let { round(it) } else 0.0,
        )
        current.copy(settings = next)
    }

    fun setFence(fence: Fence) = mutate {
        it.copy(
            settings = it.settings.copy(
                fence = fence.copy(radiusM = clampRadiusM(fence.radiusM), label = fence.label.take(80)),
                dismissedPin = true,
            ),
        )
    }

    fun clearFence() = mutate {
        it.copy(settings = it.settings.copy(fence = null), override = null)
    }

    fun dismissPin() = mutate { it.copy(settings = it.settings.copy(dismissedPin = true)) }

    fun startShift(zone: Zone) {
        mutate { current ->
            if (openShift(current.shifts) != null) return@mutate current
            current.copy(
                override = null,
                shifts = current.shifts + Shift(
                    id = uid(),
                    segments = listOf(Segment(uid(), zone, nowMs(), null, SegmentSource.manual)),
                ),
            )
        }
    }

    fun endShift() {
        val now = nowMs()
        mutate { current ->
            current.copy(
                override = null,
                shifts = cleanShifts(
                    current.shifts.map { shift ->
                        shift.copy(segments = shift.segments.map { if (it.end == null) it.copy(end = now) else it })
                    },
                ),
            )
        }
    }

    fun setZone(zone: Zone, source: SegmentSource, at: Double? = null) {
        val now = at ?: nowMs()
        mutate { current ->
            current.copy(
                shifts = current.shifts.map { shift ->
                    val open = shift.segments.firstOrNull { it.end == null } ?: return@map shift
                    if (open.zone == zone) return@map shift
                    val young = now - open.start < 45_000
                    if (source == SegmentSource.gps && young && open.source == SegmentSource.gps) {
                        return@map shift.copy(
                            segments = shift.segments.map {
                                if (it.id == open.id) it.copy(zone = zone, source = SegmentSource.gps) else it
                            },
                        )
                    }
                    val overtimeAt = shift.overtimeAt ?: if (open.isOvertime) open.start else null
                    val closed = shift.segments.map { if (it.id == open.id) it.copy(end = now) else it }
                    shift.copy(
                        overtimeAt = overtimeAt,
                        segments = closed + Segment(
                            id = uid(),
                            zone = zone,
                            start = now,
                            end = null,
                            source = source,
                            overtime = if (shift.overtimeAt != null || open.isOvertime) true else null,
                        ),
                    )
                },
            )
        }
    }

    fun setOverride(zone: Zone?) = mutate { it.copy(override = zone) }

    fun pinZone(zone: Zone) {
        setZone(zone, SegmentSource.pinned)
        if (records.settings.fence != null) setOverride(zone)
    }

    fun toggleOvertime() {
        val now = nowMs()
        mutate { current ->
            current.copy(
                shifts = current.shifts.map { shift ->
                    val open = shift.segments.firstOrNull { it.end == null }
                    if (open == null || shift.overtimeAt != null) shift
                    else shift.copy(overtimeAt = if (open.isOvertime) open.start else now)
                },
            )
        }
    }

    fun followLocation() {
        setOverride(null)
        val fence = records.settings.fence ?: return
        val distance = gps.distanceM ?: return
        val accuracy = gps.accuracy ?: return
        val zone = Geo.classify(distance, accuracy, fence.radiusM) ?: return
        setZone(zone, SegmentSource.gps)
    }

    fun deleteSegment(shiftId: String, segmentId: String) = mutate { current ->
        current.copy(
            shifts = current.shifts.mapNotNull { shift ->
                if (shift.id != shiftId) shift
                else {
                    val next = shift.segments.filter { it.id != segmentId || it.end == null }
                    if (next.isEmpty()) null else shift.copy(segments = next)
                }
            },
        )
    }

    fun flipSegment(shiftId: String, segmentId: String) {
        var opened: Zone? = null
        mutate { current ->
            current.copy(
                shifts = current.shifts.map { shift ->
                    if (shift.id != shiftId) shift
                    else shift.copy(
                        segments = shift.segments.map { seg ->
                            if (seg.id != segmentId) seg
                            else {
                                val zone = if (seg.zone == Zone.store) Zone.drive else Zone.store
                                if (seg.end == null) opened = zone
                                seg.copy(zone = zone, source = if (seg.end == null) SegmentSource.pinned else SegmentSource.manual)
                            }
                        },
                    )
                },
                override = opened ?: current.override,
            )
        }
    }

    fun markDrivingOvertime(dayKey: String, segmentId: String? = null) {
        val bounds = Formatters.dayBounds(dayKey)
        mutate { current ->
            current.copy(
                shifts = current.shifts.map { shift ->
                    val began = Pay.shiftStarted(shift)
                    if (began < bounds.first || began >= bounds.second) shift
                    else shift.copy(
                        segments = shift.segments.map { seg ->
                            if (seg.zone != Zone.drive) seg
                            else if (segmentId != null && seg.id != segmentId) seg
                            else seg.copy(overtime = true)
                        },
                    )
                },
            )
        }
    }

    fun addSplitHours(start: Double, end: Double, driveRatio: Double, overtime: Boolean): String? {
        if (!(end > start)) return "End has to be after the start."
        if (end - start < 60_000) return "That's under a minute."
        if (end - start > 18 * 3_600_000) return "That's over 18 hours. Split it into two blocks."
        if (Pay.overlapsExisting(records.shifts, start, end)) return "That overlaps time already logged."
        val ratio = driveRatio.coerceIn(0.0, 1.0)
        val total = end - start
        var driveMs = round(total * ratio)
        var storeMs = total - driveMs
        if (storeMs > 0 && storeMs < 60_000) {
            driveMs += storeMs
            storeMs = 0.0
        }
        if (driveMs > 0 && driveMs < 60_000) {
            storeMs += driveMs
            driveMs = 0.0
        }
        val segments = mutableListOf<Segment>()
        if (storeMs >= 60_000) {
            segments.add(Segment(uid(), Zone.store, start, start + storeMs, SegmentSource.manual, if (overtime) true else null))
        }
        if (driveMs >= 60_000) {
            segments.add(Segment(uid(), Zone.drive, start + storeMs, end, SegmentSource.manual, if (overtime) true else null))
        }
        if (segments.isEmpty()) return "That's under a minute."
        mutate { it.copy(shifts = it.shifts + Shift(uid(), segments)) }
        return null
    }

    fun setDayHours(dayKey: String, storeHours: Double, driveHours: Double): String? {
        if (!storeHours.isFinite() || !driveHours.isFinite() || storeHours < 0 || driveHours < 0) {
            return "Enter hours as a number, or 0."
        }
        if (storeHours > 18 || driveHours > 18) return "That's over 18 hours."
        val bounds = Formatters.dayBounds(dayKey)
        val onDay = records.shifts.filter {
            val began = Pay.shiftStarted(it)
            began >= bounds.first && began < bounds.second
        }
        if (onDay.any { shift -> shift.segments.any { it.end == null } }) {
            return "Clock out before editing this day."
        }
        val segments = mutableListOf<Segment>()
        var cursor = bounds.first
        fun addBlock(hours: Double, zone: Zone) {
            val ms = round(hours * 3_600_000.0)
            if (ms < 60_000) return
            segments.add(Segment(uid(), zone, cursor, cursor + ms, SegmentSource.manual))
            cursor += ms
        }
        addBlock(storeHours, Zone.store)
        addBlock(driveHours, Zone.drive)
        val drop = onDay.map { it.id }.toSet()
        mutate { current ->
            val kept = current.shifts.filter { it.id !in drop }
            current.copy(shifts = if (segments.isEmpty()) kept else kept + Shift(uid(), segments))
        }
        return null
    }

    fun addCash(date: String, amount: Double, note: String) = mutate {
        it.copy(cash = it.cash + CashEntry(uid(), date, amount, note.take(80)))
    }

    fun deleteCash(id: String) = mutate { it.copy(cash = it.cash.filter { entry -> entry.id != id }) }

    fun replaceAll(saved: SavedRecords) {
        synchronized(lock) {
            records = sanitize(saved).copy(override = null)
            persistLocked()
        }
        notifyListeners()
    }

    fun resetAll() {
        synchronized(lock) {
            records = SavedRecords()
            gps = GpsFix()
            persistLocked()
        }
        notifyListeners()
    }

    fun backupText(): String = JsonRecords.backupJson(records)

    fun setGpsFix(lat: Double, lng: Double, accuracy: Double, distanceM: Double?, at: Double) {
        gps = GpsFix(GpsStatus.watching, lat, lng, accuracy, distanceM, at)
        notifyListeners()
    }

    fun setGpsStatus(status: GpsStatus) {
        gps = gps.copy(status = status)
        notifyListeners()
    }

    fun setAuthLabel(label: String) {
        authLabel = label
        notifyListeners()
    }

    fun considerGps(lat: Double, lng: Double, accuracy: Double, at: Double, candidate: ZoneCandidate?): ZoneCandidate? {
        val fence = records.settings.fence
        val distance = fence?.let { Geo.haversine(lat, lng, it.lat, it.lng) }
        setGpsFix(lat, lng, accuracy, distance, at)
        val shift = openShift(records.shifts) ?: return null
        val current = openSegment(shift)?.zone ?: return null
        if (fence == null || distance == null || records.override != null) return null
        val zone = Geo.classify(distance, accuracy, fence.radiusM) ?: return candidate
        if (zone == current) return null
        val clear = if (zone == Zone.store) {
            distance + accuracy < fence.radiusM * 0.55
        } else {
            distance - accuracy > fence.radiusM * 1.7
        }
        if (clear || (candidate?.zone == zone && at - candidate.since > 20_000)) {
            setZone(zone, SegmentSource.gps, at)
            return null
        }
        return if (candidate?.zone != zone) ZoneCandidate(zone, at) else candidate
    }

    private fun mutate(block: (SavedRecords) -> SavedRecords) {
        synchronized(lock) {
            records = block(records)
            persistLocked()
        }
        notifyListeners()
    }

    private fun persistLocked() {
        file.writeText(JsonRecords.encode(records))
    }

    private fun sanitize(saved: SavedRecords): SavedRecords {
        var settings = saved.settings
        settings = settings.copy(
            storeRate = saneRate(settings.storeRate, 10.0),
            driveRate = saneRate(settings.driveRate, 5.0),
        )
        val fence = settings.fence
        if (fence != null) {
            settings = if (!fence.lat.isFinite() || !fence.lng.isFinite()) {
                settings.copy(fence = null)
            } else {
                settings.copy(fence = fence.copy(radiusM = clampRadiusM(fence.radiusM)))
            }
        }
        return saved.copy(name = cleanName(saved.name), settings = settings)
    }

    private fun cleanShifts(shifts: List<Shift>): List<Shift> =
        shifts.mapNotNull { shift ->
            val next = shift.segments.filter { it.end == null || (it.end - it.start) >= 1000 }
            if (next.isEmpty()) null else shift.copy(segments = next)
        }

    private fun notifyListeners() {
        listeners.forEach { it() }
    }
}

data class ZoneCandidate(val zone: Zone, val since: Double)
