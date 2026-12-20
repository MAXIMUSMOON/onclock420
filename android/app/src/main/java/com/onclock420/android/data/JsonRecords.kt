package com.onclock420.android.data

import org.json.JSONArray
import org.json.JSONObject

object JsonRecords {
    fun encode(saved: SavedRecords): String {
        val root = JSONObject()
        root.put("name", saved.name)
        root.put("settings", settingsJson(saved.settings))
        root.put("shifts", JSONArray().also { arr -> saved.shifts.forEach { arr.put(shiftJson(it)) } })
        root.put("cash", JSONArray().also { arr -> saved.cash.forEach { arr.put(cashJson(it)) } })
        if (saved.override != null) root.put("override", saved.override.name) else root.put("override", JSONObject.NULL)
        return root.toString()
    }

    fun decode(raw: String): SavedRecords? {
        return try {
            val root = JSONObject(raw)
            val state = root.optJSONObject("state") ?: root
            readState(state)
        } catch (_: Exception) {
            null
        }
    }

    fun backupJson(saved: SavedRecords): String {
        val root = JSONObject()
        root.put("kind", "hours-backup")
        root.put("version", 1)
        root.put("savedAt", nowMs())
        root.put("name", saved.name)
        root.put("settings", settingsJson(saved.settings))
        root.put("shifts", JSONArray().also { arr -> saved.shifts.forEach { arr.put(shiftJson(it)) } })
        root.put("cash", JSONArray().also { arr -> saved.cash.forEach { arr.put(cashJson(it)) } })
        return root.toString(2)
    }

    fun readBackup(raw: String): SavedRecords? {
        return try {
            val root = JSONObject(raw)
            if (root.optString("kind") != "hours-backup") {
                val state = root.optJSONObject("state") ?: root
                return readState(state)
            }
            readState(root)
        } catch (_: Exception) {
            null
        }
    }

    private fun readState(state: JSONObject): SavedRecords? {
        val shifts = readShifts(state.optJSONArray("shifts") ?: JSONArray()) ?: return null
        val cash = readCash(state.optJSONArray("cash") ?: JSONArray()) ?: return null
        val settings = readSettings(state.optJSONObject("settings"))
        val override = when (state.optString("override")) {
            "store" -> Zone.store
            "drive" -> Zone.drive
            else -> null
        }
        return SavedRecords(
            name = cleanName(state.optString("name")),
            settings = settings,
            shifts = shifts,
            cash = cash,
            override = override,
        )
    }

    private fun readShifts(arr: JSONArray): List<Shift>? {
        if (arr.length() > 2000) return null
        val shifts = mutableListOf<Shift>()
        for (i in 0 until arr.length()) {
            val rec = arr.optJSONObject(i) ?: return null
            val id = rec.optString("id")
            val segs = rec.optJSONArray("segments") ?: return null
            if (id.isBlank() || segs.length() == 0 || segs.length() > 80) return null
            val segments = mutableListOf<Segment>()
            for (j in 0 until segs.length()) {
                val row = segs.optJSONObject(j) ?: return null
                val zone = Zone.entries.firstOrNull { it.name == row.optString("zone") } ?: return null
                val start = row.optDouble("start", Double.NaN)
                if (!start.isFinite()) return null
                val end = if (row.isNull("end") || !row.has("end")) null else row.optDouble("end", Double.NaN)
                if (end != null && (!end.isFinite() || end < start)) return null
                val source = SegmentSource.entries.firstOrNull { it.name == row.optString("source") } ?: SegmentSource.manual
                val overtime = row.optBoolean("overtime", false)
                segments.add(
                    Segment(
                        id = row.optString("id").take(80),
                        zone = zone,
                        start = start,
                        end = end,
                        source = source,
                        overtime = if (overtime) true else null,
                    ),
                )
            }
            val overtimeAt = if (rec.has("overtimeAt") && !rec.isNull("overtimeAt")) rec.optDouble("overtimeAt") else null
            shifts.add(Shift(id.take(80), segments, overtimeAt?.takeIf { it.isFinite() }))
        }
        return shifts
    }

    private fun readCash(arr: JSONArray): List<CashEntry>? {
        if (arr.length() > 5000) return null
        val cash = mutableListOf<CashEntry>()
        for (i in 0 until arr.length()) {
            val row = arr.optJSONObject(i) ?: return null
            val date = row.optString("date")
            val amount = row.optDouble("amount", Double.NaN)
            if (!com.onclock420.android.logic.Formatters.isDateKey(date)) return null
            if (!amount.isFinite() || amount <= 0 || amount > 100_000) return null
            cash.add(
                CashEntry(
                    id = row.optString("id").take(80),
                    date = date,
                    amount = kotlin.math.round(amount * 100.0) / 100.0,
                    note = row.optString("note").take(80),
                ),
            )
        }
        return cash
    }

    private fun readSettings(obj: JSONObject?): Settings {
        var settings = StoreDefaults.settings
        if (obj == null) return settings
        settings = settings.copy(
            storeRate = saneRate(obj.optDouble("storeRate", 10.0), 10.0),
            driveRate = saneRate(obj.optDouble("driveRate", 5.0), 5.0),
            filing = Filing.entries.firstOrNull { it.name == obj.optString("filing") } ?: Filing.single,
            otherIncome = obj.optDouble("otherIncome", 0.0).let { if (it.isFinite() && it >= 0 && it <= 2_000_000) it else 0.0 },
            dismissedPin = obj.optBoolean("dismissedPin", true),
            fence = null,
        )
        val fence = obj.optJSONObject("fence")
        if (fence != null) {
            val lat = fence.optDouble("lat", Double.NaN)
            val lng = fence.optDouble("lng", Double.NaN)
            if (lat.isFinite() && lng.isFinite()) {
                settings = settings.copy(
                    fence = Fence(
                        lat = lat,
                        lng = lng,
                        radiusM = clampRadiusM(fence.optDouble("radiusM", StoreDefaults.radiusM)),
                        label = fence.optString("label", "Store").take(80),
                    ),
                )
            }
        }
        return settings
    }

    private fun settingsJson(settings: Settings): JSONObject {
        val obj = JSONObject()
        obj.put("storeRate", settings.storeRate)
        obj.put("driveRate", settings.driveRate)
        obj.put("filing", settings.filing.name)
        obj.put("otherIncome", settings.otherIncome)
        obj.put("dismissedPin", settings.dismissedPin)
        val fence = settings.fence
        if (fence == null) {
            obj.put("fence", JSONObject.NULL)
        } else {
            obj.put(
                "fence",
                JSONObject()
                    .put("lat", fence.lat)
                    .put("lng", fence.lng)
                    .put("radiusM", fence.radiusM)
                    .put("label", fence.label),
            )
        }
        return obj
    }

    private fun shiftJson(shift: Shift): JSONObject {
        val obj = JSONObject()
        obj.put("id", shift.id)
        obj.put(
            "segments",
            JSONArray().also { arr ->
                shift.segments.forEach { seg ->
                    val row = JSONObject()
                    row.put("id", seg.id)
                    row.put("zone", seg.zone.name)
                    row.put("start", seg.start)
                    if (seg.end == null) row.put("end", JSONObject.NULL) else row.put("end", seg.end)
                    row.put("source", seg.source.name)
                    row.put("overtime", seg.isOvertime)
                    arr.put(row)
                }
            },
        )
        if (shift.overtimeAt != null) obj.put("overtimeAt", shift.overtimeAt)
        return obj
    }

    private fun cashJson(entry: CashEntry): JSONObject =
        JSONObject()
            .put("id", entry.id)
            .put("date", entry.date)
            .put("amount", entry.amount)
            .put("note", entry.note)
}
