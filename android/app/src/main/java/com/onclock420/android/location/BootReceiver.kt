package com.onclock420.android.location

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.onclock420.android.OnClockApp
import com.onclock420.android.data.openShift

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action != Intent.ACTION_BOOT_COMPLETED) return
        val app = context.applicationContext as? OnClockApp ?: return
        app.store.load()
        if (openShift(app.store.records.shifts) != null) {
            ShiftLocationService.start(context)
        }
    }
}
