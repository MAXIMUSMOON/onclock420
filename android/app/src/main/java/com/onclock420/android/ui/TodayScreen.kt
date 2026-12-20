package com.onclock420.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.Fence
import com.onclock420.android.data.GpsStatus
import com.onclock420.android.data.StoreDefaults
import com.onclock420.android.data.Zone
import com.onclock420.android.data.openSegment
import com.onclock420.android.data.openShift
import com.onclock420.android.location.LocationActions
import com.onclock420.android.location.ShiftLocationService
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Geo
import com.onclock420.android.logic.Pay

@Composable
fun TodayScreen(now: Double, onNeedLocation: () -> Unit) {
    val store = OnClockApp.instance.store
    val context = LocalContext.current
    val records = store.records
    val shift = openShift(records.shifts)
    val segment = openSegment(shift)
    val zone = segment?.zone
    val onClock = zone != null
    val overtime = shift?.overtimeAt != null || segment?.isOvertime == true
    val baseRate = if (zone == Zone.drive) records.settings.driveRate else records.settings.storeRate
    val rate = if (overtime) baseRate * 1.5 else baseRate
    val today = Formatters.dateKey(now)
    val workDay = shift?.let { Formatters.dateKey(Pay.shiftStarted(it)) } ?: today
    val workBounds = Formatters.dayBounds(workDay)
    val day = Pay.rangeTotals(records.shifts, records.cash, records.settings, workBounds.first, workBounds.second, now)
    val weekKey = Formatters.weekStartKey(workBounds.first)
    val week = Pay.rangeTotals(
        records.shifts,
        records.cash,
        records.settings,
        Formatters.dayBounds(weekKey).first,
        Formatters.dayBounds(Formatters.addDaysKey(weekKey, 7)).first,
        now,
    )
    val year = Pay.yearSnapshot(records.shifts, records.cash, records.settings, now)
    val net = Pay.takeHome(day, year.effective)
    var pinError by remember { mutableStateOf<String?>(null) }
    var pendingAccuracy by remember { mutableStateOf<Double?>(null) }
    var pendingLat by remember { mutableStateOf<Double?>(null) }
    var pendingLng by remember { mutableStateOf<Double?>(null) }

    Column(Modifier.padding(bottom = 24.dp)) {
        Spacer(Modifier.height(24.dp))
        Title("Hello, ${records.name}", 44)
        Column(
            Modifier
                .padding(top = 32.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(if (zone == Zone.drive) Palette.cyan.copy(alpha = 0.12f) else Palette.purple.copy(alpha = 0.10f))
                .padding(horizontal = 20.dp, vertical = 32.dp),
        ) {
            Text(
                if (onClock) {
                    if (overtime) "Overtime" else if (zone == Zone.drive) "Driving" else "In the store"
                } else {
                    "Clock in"
                },
                color = Palette.muted,
                fontSize = 14.sp,
            )
            Text(
                Formatters.rateText(rate),
                color = if (zone == Zone.drive) Palette.cyan else Palette.purple,
                fontSize = 68.sp,
                fontWeight = FontWeight.SemiBold,
                fontFamily = FontFamily.Serif,
                modifier = Modifier.padding(top = 12.dp),
            )
            Text(if (overtime) "time and a half" else "per hour", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            Spacer(Modifier.height(32.dp))
            if (onClock) {
                AppButton(if (overtime) "Overtime on" else "Start overtime", disabled = overtime) { store.toggleOvertime() }
                if (records.settings.fence == null || store.gps.status != GpsStatus.watching || records.override != null) {
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Column(Modifier.weight(1f)) {
                            AppButton("In store", if (zone == Zone.store) ButtonKind.Primary else ButtonKind.Secondary) { store.pinZone(Zone.store) }
                        }
                        Column(Modifier.weight(1f)) {
                            AppButton("Driving", if (zone == Zone.drive) ButtonKind.Primary else ButtonKind.Secondary) { store.pinZone(Zone.drive) }
                        }
                    }
                }
                if (records.override != null && records.settings.fence != null) {
                    Spacer(Modifier.height(8.dp))
                    AppButton("Follow location again", ButtonKind.Ghost) { store.followLocation() }
                }
                Spacer(Modifier.height(8.dp))
                AppButton("Clock out", ButtonKind.Secondary) {
                    store.endShift()
                    ShiftLocationService.sync(context)
                }
            } else {
                AppButton("Clock in") {
                    onNeedLocation()
                    store.startShift(Zone.store)
                    ShiftLocationService.sync(context)
                    if (records.settings.fence != null) ShiftLocationService.requestFix(context)
                }
            }
            Spacer(Modifier.height(16.dp))
            if (onClock && overtime) Text("Overtime stays on until you clock out.", color = Palette.muted, fontSize = 14.sp)
            Text(
                if (onClock) locationNote() else "Starts in the store. Driving pay starts when you leave.",
                color = Palette.muted,
                fontSize = 14.sp,
            )
        }

        if (records.settings.fence == null && !records.settings.dismissedPin) {
            Spacer(Modifier.height(24.dp))
            Panel {
                Title("Where's the store?", 24)
                Text(
                    "Stand inside it and drop a pin. Inside the circle is store pay. Once you leave the circle, a shift switches to driving pay.",
                    color = Palette.muted,
                    fontSize = 14.sp,
                    modifier = Modifier.padding(top = 8.dp),
                )
                Spacer(Modifier.height(16.dp))
                if (pendingAccuracy != null) {
                    Text("That fix is only good to about ${Geo.formatDistance(pendingAccuracy!!)}. It can still work. Try again by a window if you can.", color = Palette.muted, fontSize = 14.sp)
                    Spacer(Modifier.height(8.dp))
                    AppButton("Try again") { capturePin(context, onNeedLocation, true, { pinError = it }, { lat, lng, acc ->
                        pendingLat = lat; pendingLng = lng; pendingAccuracy = acc
                    }) { pendingAccuracy = null } }
                    Spacer(Modifier.height(8.dp))
                    AppButton("Save this pin anyway", ButtonKind.Secondary) {
                        val lat = pendingLat
                        val lng = pendingLng
                        if (lat != null && lng != null) {
                            store.setFence(Fence(lat, lng, StoreDefaults.radiusM, "Where I was standing"))
                        }
                        pendingAccuracy = null
                    }
                } else {
                    AppButton("I'm at the store — drop a pin") {
                        capturePin(context, onNeedLocation, true, { pinError = it }, { lat, lng, acc ->
                            pendingLat = lat; pendingLng = lng; pendingAccuracy = acc
                        }) { pendingAccuracy = null }
                    }
                    Spacer(Modifier.height(8.dp))
                    AppButton("Allow location, I'll pin it later", ButtonKind.Secondary) {
                        onNeedLocation()
                        store.dismissPin()
                    }
                    Spacer(Modifier.height(8.dp))
                    AppButton("I'll switch rates myself", ButtonKind.Ghost) { store.dismissPin() }
                }
                if (pinError != null) Text(pinError!!, color = Palette.red, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
            }
        }

        if (day.gross >= 0.005 || shift != null) {
            Spacer(Modifier.height(32.dp))
            Text(
                if (workDay == today) "Today, before tax" else "${Formatters.weekdayLong(workBounds.first)}, before tax",
                color = Palette.muted,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(8.dp))
            MoneyPair(day.gross, net)
            PayLine("In the store", Formatters.money(day.storePay), Formatters.hoursLabel(day.storeMs))
            PayLine("Driving", Formatters.money(day.drivePay), Formatters.hoursLabel(day.driveMs))
            if (day.overtimeMs > 0) PayLine("Overtime", Formatters.money(day.overtimePay), Formatters.hoursLabel(day.overtimeMs))
            PayLine("Cash", Formatters.money(day.cash), "Not taxed")
        }

        Spacer(Modifier.height(40.dp))
        Row(Modifier.fillMaxWidth()) {
            Text("This week", color = Palette.muted, fontSize = 14.sp)
            Spacer(Modifier.weight(1f))
            Text(
                "${Formatters.money(week.gross)} · ${Formatters.money(Pay.takeHome(week, year.effective))} after tax",
                color = Palette.muted,
                fontSize = 14.sp,
            )
        }
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            repeat(7) { index ->
                val key = Formatters.addDaysKey(weekKey, index)
                val bounds = Formatters.dayBounds(key)
                val totals = Pay.rangeTotals(records.shifts, records.cash, records.settings, bounds.first, bounds.second, now)
                Column(
                    Modifier
                        .weight(1f)
                        .height(56.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (key == workDay) Palette.surface else Palette.bg)
                        .padding(4.dp),
                ) {
                    Text(Formatters.weekdayNarrow(bounds.first), color = Palette.muted, fontSize = 12.sp)
                    Text(if (totals.gross >= 0.5) Formatters.cellMoney(totals.gross) else "–", color = Palette.fg, fontSize = 12.sp)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        var yearText = "${year.year} so far ${Formatters.money(year.wages + year.cash)} before tax"
        if (year.totalIncome > 0) {
            yearText += " · about ${((1 - year.effective) * 100).toInt()}¢ of each hourly dollar"
        }
        Text(yearText, color = Palette.muted, fontSize = 14.sp)
    }
}

private fun locationNote(): String {
    val store = OnClockApp.instance.store
    val fence = store.records.settings.fence
    var text = "This rate stays until you change it."
    if (fence == null) text = "No store circle yet, so this stays on store pay."
    else if (store.gps.status == GpsStatus.denied) text = "Location is off. The rate will not switch on its own."
    else if (store.gps.status == GpsStatus.unavailable) text = "This phone is not sharing a location."
    else if (store.gps.status == GpsStatus.searching || store.gps.status == GpsStatus.idle) text = "Finding your location."
    else if (store.records.override != null) text = "Holding this rate."
    else if (store.gps.status == GpsStatus.watching) {
        val fuzzy = (store.gps.accuracy ?: 0.0) > fence.radiusM
        text = when {
            fuzzy -> "Location is fuzzy, so this rate is holding."
            openSegment(openShift(store.records.shifts))?.zone == Zone.drive -> "Switches when you come back."
            else -> "Switches when you leave."
        }
    } else text = "Switches when you leave the store."
    if (store.authLabel == "whenInUse") text += " For a locked phone, allow location all the time."
    else if (store.authLabel == "always") text += " Location keeps checking while this shift is open."
    return text
}

private fun capturePin(
    context: android.content.Context,
    onNeedLocation: () -> Unit,
    save: Boolean,
    onError: (String) -> Unit,
    onFuzzy: (Double, Double, Double) -> Unit,
    onSaved: () -> Unit,
) {
    onNeedLocation()
    LocationActions.requestCurrent(context) { location ->
        if (location == null) {
            onError(
                if (OnClockApp.instance.store.gps.status == GpsStatus.denied) {
                    "Location is blocked. Allow it for onClock420 in Settings. You can still switch rates by hand."
                } else {
                    "No fix yet. Try again near a window, or switch rates by hand."
                },
            )
            return@requestCurrent
        }
        if (!save) {
            OnClockApp.instance.store.dismissPin()
            return@requestCurrent
        }
        if (location.accuracy > 100f) {
            onFuzzy(location.latitude, location.longitude, location.accuracy.toDouble())
            return@requestCurrent
        }
        OnClockApp.instance.store.setFence(
            Fence(location.latitude, location.longitude, StoreDefaults.radiusM, "Where I was standing"),
        )
        onSaved()
    }
}
