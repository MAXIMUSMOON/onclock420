package com.onclock420.android

import android.app.Application
import com.onclock420.android.data.HoursStore
import com.onclock420.android.data.WebMigrator
import com.onclock420.android.data.openShift
import com.onclock420.android.location.ShiftLocationService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class OnClockApp : Application() {
    lateinit var store: HoursStore
        private set

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    override fun onCreate() {
        super.onCreate()
        instance = this
        store = HoursStore(this)
        store.load()
        scope.launch {
            if (store.records.shifts.isEmpty() && store.records.cash.isEmpty()) {
                WebMigrator.migrate(this@OnClockApp)?.let { store.applyMigrated(it) }
            }
            store.markReady()
            if (openShift(store.records.shifts) != null) {
                ShiftLocationService.start(this@OnClockApp)
            }
        }
    }

    companion object {
        lateinit var instance: OnClockApp
            private set
    }
}
