package com.onclock420.android.logic

import com.onclock420.android.data.CashEntry
import com.onclock420.android.data.Segment
import com.onclock420.android.data.Settings
import com.onclock420.android.data.Shift
import com.onclock420.android.data.Zone
import java.util.Calendar

data class RangeTotals(
    var storeMs: Double = 0.0,
    var driveMs: Double = 0.0,
    var overtimeMs: Double = 0.0,
    var storePay: Double = 0.0,
    var drivePay: Double = 0.0,
    var overtimePay: Double = 0.0,
    var wages: Double = 0.0,
    var cash: Double = 0.0,
    var gross: Double = 0.0,
)

data class YearSnapshot(
    val year: Int,
    val wages: Double,
    val cash: Double,
    val totalIncome: Double,
    val tax: TaxBill,
    val effective: Double,
)

data class DaySlice(
    val id: String,
    val shiftId: String,
    val segment: Segment,
    val start: Double,
    val end: Double,
    val open: Boolean,
    val pay: Double,
    val spans: Boolean,
)

object Pay {
    fun shiftStarted(shift: Shift): Double = shift.segments.minOfOrNull { it.start } ?: 0.0

    fun rangeTotals(
        shifts: List<Shift>,
        cash: List<CashEntry>,
        rates: Settings,
        start: Double,
        end: Double,
        now: Double,
    ): RangeTotals {
        val totals = RangeTotals()
        for (shift in shifts) {
            val started = shiftStarted(shift)
            if (!(started >= start && started < end)) continue
            for (seg in shift.segments) {
                val segEnd = seg.end ?: now
                val ms = maxOf(0.0, segEnd - seg.start)
                if (ms == 0.0) continue
                val rate = if (seg.zone == Zone.store) rates.storeRate else rates.driveRate
                var regular = ms
                var ot = 0.0
                if (seg.isOvertime) {
                    regular = 0.0
                    ot = ms
                } else if (shift.overtimeAt != null) {
                    val cut = shift.overtimeAt
                    regular = maxOf(0.0, minOf(segEnd, cut) - seg.start)
                    ot = maxOf(0.0, segEnd - maxOf(seg.start, cut))
                }
                if (regular > 0) {
                    if (seg.zone == Zone.store) totals.storeMs += regular else totals.driveMs += regular
                }
                if (ot > 0) {
                    totals.overtimeMs += ot
                    totals.overtimePay += (ot / 3_600_000.0) * rate * 1.5
                }
            }
        }
        totals.storePay = (totals.storeMs / 3_600_000.0) * rates.storeRate
        totals.drivePay = (totals.driveMs / 3_600_000.0) * rates.driveRate
        for (entry in cash) {
            val t = Formatters.dayBounds(entry.date).first
            if (t >= start && t < end) totals.cash += entry.amount
        }
        totals.wages = totals.storePay + totals.drivePay + totals.overtimePay
        totals.gross = totals.wages + totals.cash
        return totals
    }

    fun yearSnapshot(shifts: List<Shift>, cash: List<CashEntry>, settings: Settings, now: Double): YearSnapshot {
        val cal = Calendar.getInstance()
        cal.timeInMillis = now.toLong()
        val year = cal.get(Calendar.YEAR)
        val bounds = Formatters.yearBounds(year)
        val totals = rangeTotals(shifts, cash, settings, bounds.first, bounds.second, now)
        val totalIncome = maxOf(0.0, totals.wages + settings.otherIncome)
        val tax = Tax.taxOn(totalIncome, settings.filing)
        return YearSnapshot(
            year = year,
            wages = totals.wages,
            cash = totals.cash,
            totalIncome = totalIncome,
            tax = tax,
            effective = if (totalIncome > 0) tax.total / totalIncome else 0.0,
        )
    }

    fun takeHome(totals: RangeTotals, effective: Double): Double =
        totals.wages * (1 - effective) + totals.cash

    fun afterTax(gross: Double, effective: Double): Double = gross * (1 - effective)

    fun slicesOnDay(shifts: List<Shift>, rates: Settings, key: String, now: Double): List<DaySlice> {
        val bounds = Formatters.dayBounds(key)
        val slices = mutableListOf<DaySlice>()
        for (shift in shifts) {
            val started = shiftStarted(shift)
            if (!(started >= bounds.first && started < bounds.second)) continue
            for (segment in shift.segments) {
                val segEnd = segment.end ?: now
                if (segEnd <= segment.start) continue
                val rate = if (segment.zone == Zone.store) rates.storeRate else rates.driveRate
                val crosses = Formatters.dateKey(segment.start) != Formatters.dateKey(maxOf(segment.start, segEnd - 1))
                val parts = mutableListOf<Triple<Double, Double, Boolean>>()
                val cut = shift.overtimeAt
                if (segment.isOvertime || cut == null || segEnd <= cut || segment.start >= cut) {
                    val overtime = segment.isOvertime || (cut != null && segment.start >= cut)
                    parts.add(Triple(segment.start, segEnd, overtime))
                } else {
                    parts.add(Triple(segment.start, cut, false))
                    parts.add(Triple(cut, segEnd, true))
                }
                for (part in parts) {
                    if (part.second <= part.first) continue
                    slices.add(
                        DaySlice(
                            id = "${segment.id}-${part.first.toInt()}",
                            shiftId = shift.id,
                            segment = segment.copy(overtime = part.third),
                            start = part.first,
                            end = part.second,
                            open = segment.end == null && part.second == segEnd,
                            pay = ((part.second - part.first) / 3_600_000.0) * rate * (if (part.third) 1.5 else 1.0),
                            spans = crosses,
                        ),
                    )
                }
            }
        }
        return slices.sortedBy { it.start }
    }

    fun overlapsExisting(shifts: List<Shift>, start: Double, end: Double): Boolean {
        for (shift in shifts) {
            for (seg in shift.segments) {
                val segEnd = seg.end ?: Double.POSITIVE_INFINITY
                val overlap = maxOf(0.0, minOf(segEnd, end) - maxOf(seg.start, start))
                if (overlap > 60_000) return true
            }
        }
        return false
    }
}
