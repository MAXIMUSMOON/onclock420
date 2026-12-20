package com.onclock420.android.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.OnClockApp
import com.onclock420.android.R
import com.onclock420.android.data.cleanName
import com.onclock420.android.data.nowMs
import com.onclock420.android.data.openShift
import com.onclock420.android.logic.Formatters
import com.onclock420.android.logic.Pay
import kotlinx.coroutines.delay

enum class AppTab(val label: String) {
    Today("Today"),
    Calendar("Calendar"),
    Clock("Clock"),
    Stats("Stats"),
    Setup("Setup"),
}

@Composable
fun RootScreen(tick: Int, onNeedLocation: () -> Unit) {
    val store = OnClockApp.instance.store
    var tab by remember { mutableStateOf(AppTab.Today) }
    var draft by remember { mutableStateOf("") }
    var now by remember { mutableDoubleStateOf(nowMs()) }
    val ready = store.ready
    val name = store.records.name
    val open = openShift(store.records.shifts) != null
    val (updateState, updateActions) = rememberUpdateState()

    LaunchedEffect(open, tab) {
        while (true) {
            now = nowMs()
            delay(if (open || tab == AppTab.Clock) 200 else 15_000)
        }
    }

    Box(Modifier.fillMaxSize().background(Palette.bg)) {
        when {
            !ready -> Unit
            name.isEmpty() -> {
                Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.Bottom) {
                    Title("Welcome", 44)
                    Text("Enter your name to start.", color = Palette.muted, modifier = Modifier.padding(top = 12.dp))
                    FieldLabel("Name")
                    AppField(draft, { draft = it }, "Name")
                    Spacer(Modifier.height(16.dp))
                    AppButton("Continue", disabled = cleanName(draft).isEmpty()) { store.setName(draft) }
                    Spacer(Modifier.height(24.dp))
                }
            }
            else -> {
                Column(Modifier.fillMaxSize()) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("onClock", color = Palette.purple, fontSize = 28.sp, fontWeight = FontWeight.SemiBold, fontFamily = FontFamily.Serif)
                        Text("420", color = Palette.pink, fontSize = 28.sp, fontWeight = FontWeight.SemiBold, fontFamily = FontFamily.Serif)
                        Spacer(Modifier.weight(1f))
                        Image(painterResource(R.drawable.kitten), contentDescription = null, modifier = Modifier.width(84.dp))
                    }
                    Box(Modifier.fillMaxWidth().height(1.dp).background(Palette.purple.copy(alpha = 0.42f)))
                    Column(
                        Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
                    ) {
                        LongShiftAlert(now)
                        if (tab != AppTab.Setup) {
                            Spacer(Modifier.height(16.dp))
                            UpdateBanner(updateState, updateActions)
                        }
                        when (tab) {
                            AppTab.Today -> TodayScreen(now, onNeedLocation)
                            AppTab.Calendar -> CalendarScreen(now)
                            AppTab.Clock -> MeterScreen(now)
                            AppTab.Stats -> StatsScreen(now)
                            AppTab.Setup -> SettingsScreen(onNeedLocation, updateState, updateActions)
                        }
                    }
                    Row(Modifier.fillMaxWidth().background(Palette.surface).padding(bottom = 8.dp, top = 6.dp)) {
                        AppTab.entries.forEach { item ->
                            Column(
                                Modifier.weight(1f).height(64.dp).clickable { tab = item },
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center,
                            ) {
                                Text(item.label, color = if (tab == item) Palette.cyan else Palette.muted, fontSize = 13.sp)
                            }
                        }
                    }
                }
            }
        }
    }
    @Suppress("UNUSED_VARIABLE")
    val ignored = tick
}

@Composable
private fun LongShiftAlert(now: Double) {
    val store = OnClockApp.instance.store
    val shift = openShift(store.records.shifts) ?: return
    val started = Pay.shiftStarted(shift)
    if (now - started < 16 * 3_600_000) return
    Spacer(Modifier.height(16.dp))
    Panel {
        Text(
            "This shift has been open for ${Formatters.durationLabel(now - started)}. End it if you already left.",
            color = Palette.muted,
            fontSize = 14.sp,
        )
        Spacer(Modifier.height(12.dp))
        AppButton("End shift", ButtonKind.Secondary) { store.endShift() }
    }
}
