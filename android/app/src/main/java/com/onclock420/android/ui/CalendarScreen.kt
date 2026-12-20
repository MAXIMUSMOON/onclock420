package com.onclock420.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.Zone
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Pay
import java.util.Calendar

@Composable
fun CalendarScreen(now: Double) {
    val store = OnClockApp.instance.store
    val records = store.records
    var year by remember { mutableStateOf(Calendar.getInstance().get(Calendar.YEAR)) }
    var month by remember { mutableStateOf(Calendar.getInstance().get(Calendar.MONTH)) }
    var selected by remember { mutableStateOf(Formatters.dateKey(now)) }
    var showHourly by remember { mutableStateOf(true) }
    var detailsOpen by remember { mutableStateOf(false) }
    val monthStart = monthStartMs(year, month)
    val monthEnd = monthStartMs(if (month == 11) year + 1 else year, if (month == 11) 0 else month + 1)
    val monthTotals = Pay.rangeTotals(records.shifts, records.cash, records.settings, monthStart, monthEnd, now)
    val today = Formatters.dateKey(now)

    Column(Modifier.padding(top = 24.dp, bottom = 24.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Title(Formatters.monthTitle(year, month), 30)
            Spacer(Modifier.weight(1f))
            Text("‹", color = Palette.fg, fontSize = 22.sp, modifier = Modifier.clickable {
                if (month == 0) { month = 11; year -= 1 } else month -= 1
            }.padding(12.dp))
            Text("›", color = Palette.fg, fontSize = 22.sp, modifier = Modifier.clickable {
                if (month == 11) { month = 0; year += 1 } else month += 1
            }.padding(12.dp))
        }
        Row(
            Modifier.fillMaxWidth().clickable { showHourly = !showHourly }.padding(top = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text("Hourly pay", color = Palette.fg)
                Text(if (showHourly) "On for every day" else "Off for every day", color = Palette.muted, fontSize = 14.sp)
            }
            Text(if (showHourly) "On" else "Off", color = Palette.cyan)
        }
        Text(
            "${Formatters.money(if (showHourly) monthTotals.gross else monthTotals.cash)} ${if (showHourly) "before tax" else "cash"} this month",
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 12.dp),
        )
        Row(Modifier.fillMaxWidth().padding(top = 16.dp)) {
            listOf("M", "T", "W", "T", "F", "S", "S").forEach {
                Text(it, color = Palette.muted, fontSize = 12.sp, modifier = Modifier.weight(1f))
            }
        }
        monthCells(year, month).chunked(7).forEach { week ->
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(0.dp)) {
                week.forEach { ms ->
                    val key = Formatters.dateKey(ms)
                    val cal = Calendar.getInstance().apply { timeInMillis = ms.toLong() }
                    val inMonth = cal.get(Calendar.MONTH) == month
                    val bounds = Formatters.dayBounds(key)
                    val totals = Pay.rangeTotals(records.shifts, records.cash, records.settings, bounds.first, bounds.second, now)
                    val amount = Formatters.cellMoney(if (showHourly) totals.gross else totals.cash)
                    Column(
                        Modifier
                            .weight(1f)
                            .height(48.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (key == selected) Palette.surface else Palette.bg)
                            .border(1.dp, if (key == today) Palette.cyan else Palette.bg, RoundedCornerShape(8.dp))
                            .clickable { selected = key }
                            .padding(4.dp),
                    ) {
                        Text("${cal.get(Calendar.DAY_OF_MONTH)}", color = Palette.muted.copy(alpha = if (inMonth) 1f else 0.4f), fontSize = 12.sp)
                        Text(amount, color = Palette.fg.copy(alpha = if (inMonth) 1f else 0.4f), fontSize = 11.sp)
                    }
                }
            }
        }
        Text(
            "View details for ${Formatters.dayTitle(selected)}",
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 16.dp).clickable { detailsOpen = !detailsOpen },
        )
        if (detailsOpen) {
            Spacer(Modifier.height(16.dp))
            DayDetail(selected, now, showHourly)
        }
        Text(
            "The switch turns hourly pay on or off for every day. Your hours stay saved. Cash is not taxed.",
            color = Palette.muted,
            fontSize = 12.sp,
            modifier = Modifier.padding(top = 8.dp),
        )
    }
}

@Composable
private fun DayDetail(dayKey: String, now: Double, showHourly: Boolean) {
    val store = OnClockApp.instance.store
    val records = store.records
    val bounds = Formatters.dayBounds(dayKey)
    val totals = Pay.rangeTotals(records.shifts, records.cash, records.settings, bounds.first, bounds.second, now)
    val year = Pay.yearSnapshot(records.shifts, records.cash, records.settings, now)
    val net = Pay.takeHome(totals, year.effective)
    val slices = Pay.slicesOnDay(records.shifts, records.settings, dayKey, now)
    val entries = records.cash.filter { it.date == dayKey }
    var cashOpen by remember { mutableStateOf(false) }
    var timeOpen by remember { mutableStateOf(false) }
    var editOpen by remember { mutableStateOf(false) }
    var blocksOpen by remember { mutableStateOf(false) }
    var amount by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var storeHours by remember { mutableStateOf("") }
    var driveHours by remember { mutableStateOf("") }
    var startHour by remember { mutableStateOf("9") }
    var startMin by remember { mutableStateOf("00") }
    var endHour by remember { mutableStateOf("17") }
    var endMin by remember { mutableStateOf("00") }
    var drivePct by remember { mutableStateOf(0f) }
    var overtime by remember { mutableStateOf(false) }
    var formError by remember { mutableStateOf<String?>(null) }

    Panel {
        Title(Formatters.dayTitle(dayKey), 24)
        Spacer(Modifier.height(16.dp))
        MoneyPair(if (showHourly) totals.gross else totals.cash, if (showHourly) net else totals.cash)
        Text(
            if (showHourly) "Before tax, with the estimate beside it." else "Hourly pay is off. This is cash only.",
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 8.dp),
        )
        records.shifts.forEach { shift ->
            val started = Pay.shiftStarted(shift)
            if (started >= bounds.first && started < bounds.second) {
                val open = shift.segments.any { it.end == null }
                val end = if (open) now else (shift.segments.mapNotNull { it.end }.maxOrNull() ?: started)
                PayLine("Clock in", Formatters.clockTime(started))
                PayLine("Clock out", if (open) "Still in" else if (Formatters.dateKey(end) == dayKey) Formatters.clockTime(end) else "${Formatters.clockTime(end)}, next day")
            }
        }
        if (showHourly) {
            PayLine("In the store", Formatters.money(totals.storePay), Formatters.hoursLabel(totals.storeMs))
            PayLine("Driving", Formatters.money(totals.drivePay), Formatters.hoursLabel(totals.driveMs))
            if (totals.overtimeMs > 0) PayLine("Overtime", Formatters.money(totals.overtimePay), Formatters.hoursLabel(totals.overtimeMs))
        }
        PayLine("Cash", Formatters.money(totals.cash), "Not taxed")
        if (slices.isEmpty()) {
            Text("No hours logged this day.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 16.dp))
        } else {
            Row(Modifier.fillMaxWidth().clickable { blocksOpen = !blocksOpen }.padding(top = 12.dp)) {
                Text("Time blocks", color = Palette.fg, modifier = Modifier.weight(1f))
                Text("${slices.size}", color = Palette.muted)
            }
            if (blocksOpen) {
                slices.forEach { slice ->
                    Column(Modifier.padding(top = 12.dp)) {
                        Text("${if (slice.segment.isOvertime) "Overtime · " else ""}${if (slice.segment.zone == Zone.store) "Store" else "Driving"}", color = Palette.fg)
                        Text(
                            "${Formatters.clockTime(slice.start)} – ${if (slice.open) "now" else Formatters.clockTime(slice.end)}${if (slice.spans) " · after midnight, still this day" else ""}",
                            color = Palette.muted,
                            fontSize = 14.sp,
                        )
                        Text(Formatters.money(slice.pay), color = Palette.fg)
                        Spacer(Modifier.height(8.dp))
                        AppButton("Mark as ${if (slice.segment.zone == Zone.store) "driving" else "store"}", ButtonKind.Secondary) {
                            store.flipSegment(slice.shiftId, slice.segment.id)
                        }
                        if (slice.segment.zone == Zone.drive && !slice.segment.isOvertime) {
                            Spacer(Modifier.height(8.dp))
                            AppButton("Overtime driving", ButtonKind.Secondary) {
                                store.markDrivingOvertime(dayKey, slice.segment.id)
                            }
                        }
                        if (!slice.open) {
                            Spacer(Modifier.height(8.dp))
                            AppButton("Remove", ButtonKind.Ghost) { store.deleteSegment(slice.shiftId, slice.segment.id) }
                        }
                    }
                }
            }
        }
        if (slices.any { it.segment.zone == Zone.drive && !it.segment.isOvertime }) {
            Spacer(Modifier.height(16.dp))
            AppButton("Mark all driving as overtime", ButtonKind.Secondary) { store.markDrivingOvertime(dayKey) }
        }
        entries.forEach { entry ->
            Row(Modifier.fillMaxWidth().padding(top = 8.dp)) {
                Column(Modifier.weight(1f)) {
                    Text(Formatters.money(entry.amount), color = Palette.fg)
                    if (entry.note.isNotEmpty()) Text(entry.note, color = Palette.muted, fontSize = 14.sp)
                }
                Text("Remove", color = Palette.muted, modifier = Modifier.clickable { store.deleteCash(entry.id) })
            }
        }
        Spacer(Modifier.height(16.dp))
        AppButton(if (cashOpen) "Close cash" else "Add cash", ButtonKind.Secondary) {
            cashOpen = !cashOpen; timeOpen = false; editOpen = false; formError = null
        }
        if (cashOpen) {
            FieldLabel("Amount")
            AppField(amount, { amount = it }, "0.00", decimal = true)
            FieldLabel("Note, optional")
            AppField(note, { note = it }, "Tips")
            Spacer(Modifier.height(8.dp))
            AppButton("Save cash") {
                val parsed = Formatters.parseMoney(amount)
                if (parsed == null) formError = "Enter a cash amount greater than zero."
                else {
                    store.addCash(dayKey, parsed, note.trim())
                    amount = ""; note = ""; formError = null; cashOpen = false
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        AppButton(if (editOpen) "Close edit" else "Edit hours", ButtonKind.Secondary) {
            editOpen = !editOpen; cashOpen = false; timeOpen = false; formError = null
            storeHours = hoursField(totals.storeMs)
            driveHours = hoursField(totals.driveMs)
        }
        if (editOpen) {
            FieldLabel("In the store · ${Formatters.money(records.settings.storeRate)}/hr")
            AppField(storeHours, { storeHours = it }, "0", decimal = true)
            FieldLabel("Driving · ${Formatters.money(records.settings.driveRate)}/hr")
            AppField(driveHours, { driveHours = it }, "0", decimal = true)
            Spacer(Modifier.height(8.dp))
            AppButton("Save hours") {
                val storeH = readHours(storeHours)
                val driveH = readHours(driveHours)
                if (storeH == null || driveH == null) formError = "Enter hours as a number, or leave the field blank for zero."
                else {
                    val reason = store.setDayHours(dayKey, storeH, driveH)
                    if (reason != null) formError = reason else { formError = null; editOpen = false }
                }
            }
        }
        Spacer(Modifier.height(8.dp))
        AppButton(if (timeOpen) "Close hours" else "Add hours", ButtonKind.Secondary) {
            timeOpen = !timeOpen; cashOpen = false; editOpen = false; formError = null
        }
        if (timeOpen) {
            FieldLabel("Start hour")
            AppField(startHour, { startHour = it }, "9", decimal = true)
            FieldLabel("Start minute")
            AppField(startMin, { startMin = it }, "00", decimal = true)
            FieldLabel("End hour")
            AppField(endHour, { endHour = it }, "17", decimal = true)
            FieldLabel("End minute")
            AppField(endMin, { endMin = it }, "00", decimal = true)
            Spacer(Modifier.height(8.dp))
            AppButton(if (overtime) "Overtime on" else "Overtime off", if (overtime) ButtonKind.Primary else ButtonKind.Secondary) { overtime = !overtime }
            Text("${drivePct.toInt()}% driving", color = Palette.muted, modifier = Modifier.padding(top = 8.dp))
            Slider(value = drivePct, onValueChange = { drivePct = it }, valueRange = 0f..100f)
            AppButton("Save hours") {
                val span = clockSpan(dayKey, startHour, startMin, endHour, endMin)
                if (span == null) formError = "Enter a start and end time."
                else {
                    val reason = store.addSplitHours(span.first, span.second, drivePct / 100.0, overtime)
                    if (reason != null) formError = reason else { formError = null; timeOpen = false }
                }
            }
        }
        if (formError != null) Text(formError!!, color = Palette.red, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
    }
}

private fun monthStartMs(year: Int, month: Int): Double {
    val cal = Calendar.getInstance()
    cal.set(year, month, 1, 0, 0, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis.toDouble()
}

private fun monthCells(year: Int, month: Int): List<Double> {
    val cal = Calendar.getInstance()
    cal.set(year, month, 1, 0, 0, 0)
    cal.set(Calendar.MILLISECOND, 0)
    val weekday = cal.get(Calendar.DAY_OF_WEEK)
    val sinceMonday = if (weekday == Calendar.SUNDAY) 6 else weekday - Calendar.MONDAY
    cal.add(Calendar.DAY_OF_MONTH, -sinceMonday)
    return (0 until 42).map {
        val ms = cal.timeInMillis.toDouble()
        cal.add(Calendar.DAY_OF_MONTH, 1)
        ms
    }
}

private fun hoursField(ms: Double): String {
    val hours = kotlin.math.round((ms / 3_600_000.0) * 100.0) / 100.0
    return if (hours > 0) hours.toString() else ""
}

private fun readHours(value: String): Double? {
    if (value.trim().isEmpty()) return 0.0
    val n = value.replace(",", ".").toDoubleOrNull() ?: return null
    if (!n.isFinite()) return null
    return kotlin.math.round(n * 100.0) / 100.0
}

private fun clockSpan(dayKey: String, sh: String, sm: String, eh: String, em: String): Pair<Double, Double>? {
    val startH = sh.toIntOrNull() ?: return null
    val startM = sm.toIntOrNull() ?: return null
    val endH = eh.toIntOrNull() ?: return null
    val endM = em.toIntOrNull() ?: return null
    val bounds = Formatters.dayBounds(dayKey)
    val cal = Calendar.getInstance()
    cal.timeInMillis = bounds.first.toLong()
    cal.set(Calendar.HOUR_OF_DAY, startH)
    cal.set(Calendar.MINUTE, startM)
    val start = cal.timeInMillis.toDouble()
    cal.timeInMillis = bounds.first.toLong()
    cal.set(Calendar.HOUR_OF_DAY, endH)
    cal.set(Calendar.MINUTE, endM)
    var end = cal.timeInMillis.toDouble()
    if (end <= start) {
        cal.add(Calendar.DAY_OF_MONTH, 1)
        end = cal.timeInMillis.toDouble()
    }
    return start to end
}
