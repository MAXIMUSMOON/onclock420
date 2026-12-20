package com.onclock420.android.ui

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.update.AppUpdater
import com.onclock420.android.update.UpdateState
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun rememberUpdateState(): Pair<UpdateState, UpdateActions> {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var state by remember { mutableStateOf(UpdateState()) }

    fun check() {
        val (name, code) = AppUpdater.currentVersion(context)
        state = state.copy(currentName = name, currentCode = code, checking = true, message = "")
        scope.launch {
            val release = withContext(Dispatchers.IO) { AppUpdater.fetchRelease() }
            state = state.copy(
                checking = false,
                release = release,
                message = if (release == null) "Could not check for an update." else "",
            )
        }
    }

    fun install() {
        val release = state.release ?: return
        state = state.copy(installing = true, progress = 0, message = "Downloading the update…")
        scope.launch {
            try {
                val apk = withContext(Dispatchers.IO) {
                    AppUpdater.downloadApk(context, release.apkUrl) { percent ->
                        state = state.copy(progress = percent, message = "Downloading the update…")
                    }
                }
                val message = AppUpdater.openInstaller(context, apk)
                state = state.copy(installing = false, progress = 100, message = message)
            } catch (_: Exception) {
                state = state.copy(installing = false, message = "The update could not be downloaded.")
            }
        }
    }

    LaunchedEffect(Unit) { check() }
    return state to UpdateActions(::check, ::install)
}

class UpdateActions(
    val check: () -> Unit,
    val install: () -> Unit,
)

@Composable
fun UpdateBanner(state: UpdateState, actions: UpdateActions) {
    val release = state.release ?: return
    if (!state.available) return
    Panel {
        Text("Update ready", color = Palette.muted, fontSize = 14.sp)
        Title("Version ${release.versionName}", 24)
        Text(
            release.notes.ifBlank { "A newer Android build is ready to install from inside the app." },
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 8.dp),
        )
        Spacer(Modifier.height(16.dp))
        AppButton(if (state.installing) "Updating… ${state.progress}%" else "Update now", disabled = state.installing) {
            actions.install()
        }
        if (state.message.isNotBlank()) {
            Text(state.message, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
        }
    }
}

@Composable
fun UpdateSetupPanel(state: UpdateState, actions: UpdateActions) {
    Panel {
        Text("App update", color = Palette.fg)
        Text(
            "This phone is on version ${state.currentName.ifBlank { "…" }} (${if (state.currentCode > 0) state.currentCode else "…"}). The app checks the published version number and offers the update here.",
            color = Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 8.dp),
        )
        val release = state.release
        Text(
            when {
                state.available && release != null -> "Version ${release.versionName} is ready.${if (release.notes.isNotBlank()) " ${release.notes}" else ""}"
                state.checking -> "Checking for an update…"
                else -> "This is the latest version."
            },
            color = if (state.available) Palette.fg else Palette.muted,
            fontSize = 14.sp,
            modifier = Modifier.padding(top = 12.dp),
        )
        Spacer(Modifier.height(16.dp))
        if (state.available) {
            AppButton(if (state.installing) "Updating… ${state.progress}%" else "Update now", disabled = state.installing) {
                actions.install()
            }
        } else {
            AppButton("Check for update", ButtonKind.Secondary, disabled = state.checking || state.installing) {
                actions.check()
            }
        }
        if (state.message.isNotBlank()) {
            Text(state.message, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
        }
    }
}
