package com.onclock420.android

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.core.view.WindowCompat
import com.onclock420.android.location.LocationActions
import com.onclock420.android.location.ShiftLocationService
import com.onclock420.android.ui.RootScreen

class MainActivity : ComponentActivity() {
    private var tick by mutableIntStateOf(0)
    private val listener = { tick += 1 }

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) {
        LocationActions.refreshAuth(this)
        if (Build.VERSION.SDK_INT >= 29 && LocationActions.hasFine(this) && !LocationActions.hasBackground(this)) {
            backgroundLauncher.launch(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
        }
        ShiftLocationService.sync(this)
    }

    private val backgroundLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) {
        LocationActions.refreshAuth(this)
        ShiftLocationService.sync(this)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        OnClockApp.instance.store.addListener(listener)
        requestNeededPermissions()
        setContent {
            RootScreen(tick = tick, onNeedLocation = { requestNeededPermissions() })
        }
    }

    override fun onResume() {
        super.onResume()
        OnClockApp.instance.store.load()
        LocationActions.refreshAuth(this)
        ShiftLocationService.sync(this)
    }

    override fun onDestroy() {
        OnClockApp.instance.store.removeListener(listener)
        super.onDestroy()
    }

    fun requestNeededPermissions() {
        val needed = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
        )
        if (Build.VERSION.SDK_INT >= 33) needed.add(Manifest.permission.POST_NOTIFICATIONS)
        permissionLauncher.launch(needed.toTypedArray())
    }
}
