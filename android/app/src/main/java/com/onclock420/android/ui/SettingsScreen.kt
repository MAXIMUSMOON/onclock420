package com.onclock420.android.ui

import android.content.Intent
import android.location.Geocoder
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.Fence
import com.onclock420.android.data.Filing
import com.onclock420.android.data.JsonRecords
import com.onclock420.android.data.SavedRecords
import com.onclock420.android.data.StoreDefaults
import com.onclock420.android.location.LocationActions
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Geo
import com.onclock420.android.logic.Pay
import com.onclock420.android.update.UpdateState
import java.io.File
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun SettingsScreen(onNeedLocation: () -> Unit, updateState: UpdateState, updateActions: UpdateActions) {
    val store = OnClockApp.instance.store
    val context = LocalContext.current
    val records = store.records
    val snapshot = Pay.yearSnapshot(records.shifts, records.cash, records.settings, System.currentTimeMillis().toDouble())
    var draftName by remember { mutableStateOf(records.name) }
    var storeRate by remember { mutableStateOf(rateField(records.settings.storeRate)) }
    var driveRate by remember { mutableStateOf(rateField(records.settings.driveRate)) }
    var other by remember { mutableStateOf(if (records.settings.otherIncome == 0.0) "" else records.settings.otherIncome.toInt().toString()) }
    var query by remember { mutableStateOf("") }
    var places by remember { mutableStateOf(listOf<PlaceHit>()) }
    var searchNote by remember { mutableStateOf<String?>(null) }
    var pinNote by remember { mutableStateOf<String?>(null) }
    var backupNote by remember { mutableStateOf<String?>(null) }
    var pending by remember { mutableStateOf<SavedRecords?>(null) }
    var armed by remember { mutableStateOf(false) }
    val importer = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        val text = context.contentResolver.openInputStream(uri)?.bufferedReader()?.readText().orEmpty()
        val parsed = JsonRecords.readBackup(text)
        if (parsed == null) backupNote = "That file isn't an hours backup."
        else pending = parsed
    }

    LaunchedEffect(query) {
        val trimmed = query.trim()
        if (trimmed.length < 3) {
            places = emptyList()
            searchNote = null
            return@LaunchedEffect
        }
        delay(450)
        places = withContext(Dispatchers.IO) { searchPlaces(context, trimmed) }
        searchNote = if (places.isEmpty()) "Nothing matched. Try the street and city." else null
    }

    Column(Modifier.padding(top = 24.dp, bottom = 24.dp)) {
        Title("Setup")
        Text("Rates, the store circle, and how the Bossier City estimate is figured. Shifts stay on this phone.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp, bottom = 16.dp))

        Panel {
            Text("Your name", color = Palette.fg)
            FieldLabel("Shown on the home screen")
            AppField(draftName, {
                draftName = it
                if (it.trim().isNotEmpty()) store.setName(it)
            })
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Hourly rates", color = Palette.fg)
            FieldLabel("In the store")
            AppField(storeRate, {
                storeRate = it
                it.toDoubleOrNull()?.let { n -> store.updateSettings { s -> s.copy(storeRate = n) } }
            }, decimal = true)
            FieldLabel("Driving")
            AppField(driveRate, {
                driveRate = it
                it.toDoubleOrNull()?.let { n -> store.updateSettings { s -> s.copy(driveRate = n) } }
            }, decimal = true)
            Text("Changing these recalculates days you've already logged.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Store circle", color = Palette.fg)
            Text("Inside is store pay. Outside, while a shift is running, is driving pay. A fuzzy GPS fix holds the last rate instead of flipping every few seconds. If you tap Store or Driving, that choice sticks until you follow location again.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            val fence = records.settings.fence
            if (fence != null) {
                Text(fence.label, color = Palette.fg, modifier = Modifier.padding(top = 12.dp))
                Text(String.format("%.5f, %.5f", fence.lat, fence.lng), color = Palette.muted, fontSize = 14.sp)
                FenceMap(fence, store.gps)
                FieldLabel("Circle size · ${Geo.formatRadius(fence.radiusM)}")
                Slider(
                    value = Geo.radiusFeet(fence.radiusM).toFloat(),
                    onValueChange = { feet ->
                        store.setFence(fence.copy(radiusM = Geo.feetToRadiusM(feet.toDouble())))
                    },
                    valueRange = StoreDefaults.minRadiusFt.toFloat()..StoreDefaults.maxRadiusFt.toFloat(),
                    steps = ((StoreDefaults.maxRadiusFt - StoreDefaults.minRadiusFt) / 5).toInt() - 1,
                )
                Text("Cover the building, not the parking lot. The circle starts at 150 ft.", color = Palette.muted, fontSize = 14.sp)
            } else {
                Text("No pin yet. Stand in the store, or search the address.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
            }
            Spacer(Modifier.height(16.dp))
            AppButton(if (fence == null) "Drop a pin where I'm standing" else "Move pin to where I'm standing") {
                onNeedLocation()
                LocationActions.requestCurrent(context) { location ->
                    if (location == null) {
                        pinNote = "No fix yet. Step near a window and try again."
                    } else {
                        store.setFence(
                            Fence(
                                location.latitude,
                                location.longitude,
                                store.records.settings.fence?.radiusM ?: StoreDefaults.radiusM,
                                "Where I was standing",
                            ),
                        )
                        pinNote = if (location.accuracy > 100f) "Saved, but the fix was only good to about ${location.accuracy.toInt()} m. Move the circle if the building feels wrong." else null
                    }
                }
            }
            if (fence != null) {
                Spacer(Modifier.height(8.dp))
                AppButton("Remove pin", ButtonKind.Ghost) { store.clearFence() }
            }
            if (pinNote != null) Text(pinNote!!, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
            FieldLabel("Search an address")
            AppField(query, { query = it }, "Street, Bossier City")
            if (searchNote != null) Text(searchNote!!, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            places.forEach { place ->
                Text(
                    place.label,
                    color = Palette.fg,
                    fontSize = 14.sp,
                    modifier = Modifier
                        .padding(top = 8.dp)
                        .fillMaxWidth()
                        .border(1.dp, Palette.border, RoundedCornerShape(8.dp))
                        .clickable {
                            store.setFence(Fence(place.lat, place.lng, store.records.settings.fence?.radiusM ?: StoreDefaults.radiusM, place.label.take(80)))
                            query = ""
                            places = emptyList()
                        }
                        .padding(12.dp),
                )
            }
            Text("Address search uses the phone's map lookup. Your shifts and pin stay on this phone.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            Text(
                if (store.authLabel == "always") "Location is allowed all the time, so a clocked-in shift can keep checking in the background."
                else "For background tracking, allow location all the time for onClock420.",
                color = Palette.muted,
                fontSize = 14.sp,
                modifier = Modifier.padding(top = 8.dp),
            )
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Tax estimate", color = Palette.fg)
            Text("2026 rules for someone working in Bossier City. Federal tax uses the standard deduction and the ordinary brackets. Louisiana is a flat 3% after its own deduction. Social Security is 6.2% and Medicare is 1.45%. Bossier City and Bossier Parish don't withhold a local wage tax. Cash is not taxed. This is an estimate on hourly pay, not a filing.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            Filing.entries.forEach { filing ->
                Text(
                    filing.label,
                    color = Palette.fg,
                    modifier = Modifier
                        .padding(top = 8.dp)
                        .fillMaxWidth()
                        .border(2.dp, if (records.settings.filing == filing) Palette.cyan else Palette.border, RoundedCornerShape(8.dp))
                        .clickable { store.updateSettings { it.copy(filing = filing) } }
                        .padding(12.dp),
                )
            }
            FieldLabel("Other wages you expect this year")
            AppField(other, {
                other = it
                if (it.trim().isEmpty()) store.updateSettings { s -> s.copy(otherIncome = 0.0) }
                else it.replace(Regex("[$,\\s]"), "").toDoubleOrNull()?.let { n ->
                    if (n in 0.0..2_000_000.0) store.updateSettings { s -> s.copy(otherIncome = n) }
                }
            }, "0", decimal = true)
            if (snapshot.totalIncome > 0) {
                Text(
                    "On ${Formatters.money(snapshot.totalIncome)} of hourly pay this year, the estimate is ${Formatters.money(snapshot.tax.federal)} federal, ${Formatters.money(snapshot.tax.state)} Louisiana, ${Formatters.money(snapshot.tax.socialSecurity)} Social Security, and ${Formatters.money(snapshot.tax.medicare)} Medicare. You keep about ${((1 - snapshot.effective) * 100).toInt()}¢ of each hourly dollar. Cash is left alone.",
                    color = Palette.muted,
                    fontSize = 14.sp,
                    modifier = Modifier.padding(top = 16.dp),
                )
            }
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Saved on this device", color = Palette.fg)
            Text("Shifts, cash, rates, and your name are written to this phone as you go. Nothing is sent to an account.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
        }
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("Save and load", color = Palette.fg)
            Text("Save a copy of your hours, cash, rates, and name. Load puts that copy back on this phone and replaces what is here now.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            Spacer(Modifier.height(16.dp))
            AppButton("Save a copy", ButtonKind.Secondary) {
                val file = File(context.cacheDir, "hours-${Formatters.dateKey(System.currentTimeMillis().toDouble())}.json")
                file.writeText(store.backupText())
                val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
                val share = Intent(Intent.ACTION_SEND).apply {
                    type = "application/json"
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.startActivity(Intent.createChooser(share, "Save a copy"))
                backupNote = "Saved. Keep that file somewhere besides this phone."
            }
            Spacer(Modifier.height(8.dp))
            AppButton("Load a copy", ButtonKind.Secondary) { importer.launch("application/json") }
            val waiting = pending
            if (waiting != null) {
                Text("This file has ${waiting.shifts.size} shifts and ${waiting.cash.size} cash entries. Replace the hours on this phone?", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 16.dp))
                Spacer(Modifier.height(8.dp))
                AppButton("Replace what's on this phone") {
                    store.replaceAll(waiting)
                    pending = null
                    backupNote = "Loaded. The hours on this phone now match that file."
                }
                Spacer(Modifier.height(8.dp))
                AppButton("Cancel", ButtonKind.Ghost) { pending = null }
            }
            if (backupNote != null) Text(backupNote!!, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 12.dp))
        }
        Spacer(Modifier.height(16.dp))
        UpdateSetupPanel(updateState, updateActions)
        Spacer(Modifier.height(16.dp))
        Panel {
            Text("On this phone", color = Palette.fg)
            Text("Erasing clears shifts, cash, rates, your name, and the store pin. It can't be undone.", color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
            Spacer(Modifier.height(16.dp))
            AppButton(if (armed) "Confirm erase" else "Erase everything on this phone", ButtonKind.Danger) {
                if (!armed) armed = true
                else {
                    store.resetAll()
                    storeRate = "10"
                    driveRate = "5"
                    other = ""
                    draftName = ""
                    armed = false
                }
            }
        }
    }
}

private data class PlaceHit(val label: String, val lat: Double, val lng: Double)

private fun rateField(value: Double): String =
    if (value == value.toLong().toDouble()) value.toInt().toString() else String.format("%.2f", value)

private fun searchPlaces(context: android.content.Context, query: String): List<PlaceHit> {
    return try {
        val geocoder = Geocoder(context, Locale.US)
        @Suppress("DEPRECATION")
        val hits = geocoder.getFromLocationName(query, 6, 32.2, -94.1, 32.8, -93.4).orEmpty()
        hits.mapNotNull { addr ->
            val label = listOfNotNull(addr.featureName, addr.getAddressLine(0)).distinct().joinToString(" · ")
            if (label.isBlank()) null else PlaceHit(label, addr.latitude, addr.longitude)
        }
    } catch (_: Exception) {
        emptyList()
    }
}
