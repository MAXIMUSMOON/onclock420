package com.onclock420.android.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.OnClockApp
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Pay
import com.onclock420.android.logic.RangeTotals
import java.util.Calendar
import kotlin.math.roundToInt

@Composable
fun StatsScreen(now: Double) {
    val store = OnClockApp.instance.store
    val records = store.records
    if (records.shifts.isEmpty()) {
        Column(Modifier.padding(top = 24.dp)) {
            Title("Stats")
            Text("Clock in a few times and the averages show up here.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
        }
        return
    }
    val year = Pay.yearSnapshot(records.shifts, records.cash, records.settings, now)
    var storeMs = 0.0
    var driveMs = 0.0
    var overtimeMs = 0.0
    var wages = 0.0
    var longestMs = 0.0
    var longestStart = 0.0
    val startMinutes = mutableListOf<Int>()
    val dayKeys = mutableSetOf<String>()
    var sundayPay = 0.0
    var sundayCount = 0
    var otherPay = 0.0
    var otherCount = 0
    for (shift in records.shifts) {
        val started = Pay.shiftStarted(shift)
        val figures = Pay.rangeTotals(listOf(shift), emptyList(), records.settings, started, started + 1, now)
        val ms = figures.storeMs + figures.driveMs + figures.overtimeMs
        storeMs += figures.storeMs
        driveMs += figures.driveMs
        overtimeMs += figures.overtimeMs
        wages += figures.wages
        dayKeys.add(Formatters.dateKey(started))
        val cal = Calendar.getInstance().apply { timeInMillis = started.toLong() }
        startMinutes.add(cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE))
        if (ms > longestMs) {
            longestMs = ms
            longestStart = started
        }
        if (cal.get(Calendar.DAY_OF_WEEK) == Calendar.SUNDAY) {
            sundayPay += figures.wages
            sundayCount += 1
        } else {
            otherPay += figures.wages
            otherCount += 1
        }
    }
    val totalMs = storeMs + driveMs + overtimeMs
    val days = dayKeys.size
    val avgShiftMs = totalMs / records.shifts.size
    val avgShiftPay = wages / records.shifts.size
    val blended = if (totalMs > 0) wages / (totalMs / 3_600_000.0) else 0.0
    var dayGross = 0.0
    var dayCash = 0.0
    var bestKey = ""
    var bestGross = 0.0
    for (key in dayKeys) {
        val bounds = Formatters.dayBounds(key)
        val totals = Pay.rangeTotals(records.shifts, records.cash, records.settings, bounds.first, bounds.second, now)
        dayGross += totals.gross
        dayCash += totals.cash
        if (totals.gross > bestGross) {
            bestGross = totals.gross
            bestKey = key
        }
    }
    val weekKey = Formatters.weekStartKey(now)
    val thisWeek = Pay.rangeTotals(records.shifts, records.cash, records.settings, Formatters.dayBounds(weekKey).first, Formatters.dayBounds(Formatters.addDaysKey(weekKey, 7)).first, now)
    val lastKey = Formatters.addDaysKey(weekKey, -7)
    val lastWeek = Pay.rangeTotals(records.shifts, records.cash, records.settings, Formatters.dayBounds(lastKey).first, Formatters.dayBounds(weekKey).first, now)
    val usual = startMinutes.sorted()[startMinutes.size / 2]
    val usualCal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, usual / 60)
        set(Calendar.MINUTE, usual % 60)
        set(Calendar.SECOND, 0)
    }
    val net = Pay.takeHome(RangeTotals(wages = wages, cash = dayCash, gross = wages + dayCash), year.effective)

    Column(Modifier.padding(top = 24.dp, bottom = 24.dp)) {
        Title("Stats")
        Text("From the shifts saved on this phone. A shift that runs past midnight stays on the day it started.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp, bottom = 16.dp))
        Panel {
            Text("Average shift, before tax", color = Palette.muted, fontSize = 14.sp)
            Text(Formatters.money(avgShiftPay), color = Palette.green, fontSize = 44.sp, fontWeight = FontWeight.SemiBold, fontFamily = FontFamily.Serif, modifier = Modifier.padding(top = 12.dp))
            Text("${Formatters.hoursLabel(avgShiftMs)} · ${Formatters.money(blended)}/hr blended", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
            Text("${Formatters.money(wages)} hourly so far · ${Formatters.money(net)} after tax, with cash", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            PayLine("Per day you worked", Formatters.money(if (days > 0) dayGross / days else 0.0), "$days ${if (days == 1) "day" else "days"}")
            PayLine("Cash on those days", Formatters.money(if (days > 0) dayCash / days else 0.0), "Not taxed")
            PayLine("In the store", share(storeMs, totalMs), Formatters.hoursLabel(storeMs))
            PayLine("Driving", share(driveMs, totalMs), Formatters.hoursLabel(driveMs))
            PayLine("Overtime", share(overtimeMs, totalMs), Formatters.hoursLabel(overtimeMs))
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Weeks", color = Palette.fg)
            PayLine("This week", Formatters.money(thisWeek.gross), Formatters.hoursLabel(thisWeek.storeMs + thisWeek.driveMs + thisWeek.overtimeMs))
            PayLine("Last week", Formatters.money(lastWeek.gross), Formatters.hoursLabel(lastWeek.storeMs + lastWeek.driveMs + lastWeek.overtimeMs))
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            PayLine("Best day", if (bestGross > 0) Formatters.money(bestGross) else "—", if (bestKey.isEmpty()) null else Formatters.dayTitle(bestKey))
            PayLine("Longest shift", if (longestMs > 0) Formatters.durationLabel(longestMs) else "—", if (longestStart > 0) Formatters.dayTitle(Formatters.dateKey(longestStart)) else null)
            PayLine("Usual clock-in", Formatters.clockTime(usualCal.timeInMillis.toDouble()))
            if (sundayCount > 0 && otherCount > 0) {
                PayLine("Sunday shifts", Formatters.money(sundayPay / sundayCount), "Other days ${Formatters.money(otherPay / otherCount)}")
            }
        }
    }
}

private fun share(ms: Double, total: Double): String =
    if (total > 0) "${((ms / total) * 100).roundToInt()}%" else "0%"
