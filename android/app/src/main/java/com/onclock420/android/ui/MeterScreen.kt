package com.onclock420.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.Zone
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Pay

@Composable
fun MeterScreen(now: Double) {
    val store = OnClockApp.instance.store
    var zone by remember { mutableStateOf(Zone.store) }
    var overtime by remember { mutableStateOf(false) }
    var running by remember { mutableStateOf(false) }
    var held by remember { mutableDoubleStateOf(0.0) }
    var startedAt by remember { mutableStateOf<Double?>(null) }
    val elapsed = held + if (running && startedAt != null) now - startedAt!! else 0.0
    val base = if (zone == Zone.store) store.records.settings.storeRate else store.records.settings.driveRate
    val rate = if (overtime) base * 1.5 else base
    val gross = (elapsed.coerceAtLeast(0.0) / 3_600_000.0) * rate
    val year = Pay.yearSnapshot(store.records.shifts, store.records.cash, store.records.settings, now)
    val net = Pay.afterTax(gross, year.effective)
    val penny = Formatters.secondsPerCent(rate)
    val frac = ((gross * 100) % 1.0 + 1.0) % 1.0

    Column(Modifier.padding(bottom = 24.dp)) {
        Text("Just for curiosity", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 32.dp))
        Title("Stopwatch", 30)
        Text(Formatters.money(gross), color = Palette.green, fontSize = 56.sp, fontWeight = FontWeight.SemiBold, fontFamily = FontFamily.Serif, modifier = Modifier.padding(top = 32.dp))
        Row(Modifier.padding(top = 12.dp)) {
            Text(Formatters.money(net), color = Palette.fg)
            Text(" after tax", color = Palette.muted)
        }
        Text(Formatters.stopwatch(elapsed), color = Palette.fg, fontSize = 36.sp, fontFamily = FontFamily.Serif, modifier = Modifier.padding(top = 24.dp))
        Box(Modifier.fillMaxWidth().padding(top = 24.dp).height(4.dp).clip(CircleShape).background(Palette.surface)) {
            Box(Modifier.fillMaxWidth(frac.toFloat()).height(4.dp).background(Palette.cyan))
        }
        Text(
            "${Formatters.money(rate)}/hr${if (overtime) " · time and a half" else ""} · a penny every ${penny?.let { String.format("%.1f", it) } ?: "—"}s",
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 12.dp),
        )
        Spacer(Modifier.height(32.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Column(Modifier.weight(1f)) {
                AppButton("Store · ${Formatters.money(store.records.settings.storeRate)}", if (zone == Zone.store) ButtonKind.Primary else ButtonKind.Secondary) { zone = Zone.store }
            }
            Column(Modifier.weight(1f)) {
                AppButton("Driving · ${Formatters.money(store.records.settings.driveRate)}", if (zone == Zone.drive) ButtonKind.Primary else ButtonKind.Secondary) { zone = Zone.drive }
            }
        }
        Spacer(Modifier.height(8.dp))
        AppButton(if (overtime) "Overtime on" else "Overtime off", if (overtime) ButtonKind.Primary else ButtonKind.Secondary) { overtime = !overtime }
        Spacer(Modifier.height(8.dp))
        AppButton(if (running) "Pause" else if (elapsed > 0) "Resume" else "Start") {
            if (running) {
                held += if (startedAt == null) 0.0 else now - startedAt!!
                startedAt = null
                running = false
            } else {
                startedAt = now
                running = true
            }
        }
        if (elapsed > 0) {
            Spacer(Modifier.height(8.dp))
            AppButton("Reset", ButtonKind.Ghost) {
                running = false
                startedAt = null
                held = 0.0
            }
        }
        Text("Nothing here is saved. It does not add to today’s pay.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 16.dp))
    }
}
