package com.onclock420.android.logic

import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToInt

object Formatters {
    private val us = Locale.US

    fun dateKey(ms: Double): String {
        val cal = Calendar.getInstance()
        cal.timeInMillis = ms.toLong()
        return String.format(
            us,
            "%04d-%02d-%02d",
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH) + 1,
            cal.get(Calendar.DAY_OF_MONTH),
        )
    }

    fun isDateKey(key: String): Boolean {
        val bits = key.split("-")
        if (bits.size != 3) return false
        val y = bits[0].toIntOrNull() ?: return false
        val m = bits[1].toIntOrNull() ?: return false
        val d = bits[2].toIntOrNull() ?: return false
        val cal = Calendar.getInstance()
        cal.set(Calendar.YEAR, y)
        cal.set(Calendar.MONTH, m - 1)
        cal.set(Calendar.DAY_OF_MONTH, d)
        return cal.get(Calendar.YEAR) == y && cal.get(Calendar.MONTH) == m - 1 && cal.get(Calendar.DAY_OF_MONTH) == d
    }

    fun dayBounds(key: String): Pair<Double, Double> {
        val bits = key.split("-").mapNotNull { it.toIntOrNull() }
        val cal = Calendar.getInstance()
        cal.set(Calendar.YEAR, bits.getOrElse(0) { 1970 })
        cal.set(Calendar.MONTH, bits.getOrElse(1) { 1 } - 1)
        cal.set(Calendar.DAY_OF_MONTH, bits.getOrElse(2) { 1 })
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)
        val start = cal.timeInMillis.toDouble()
        cal.add(Calendar.DAY_OF_MONTH, 1)
        return start to cal.timeInMillis.toDouble()
    }

    fun yearBounds(year: Int): Pair<Double, Double> {
        val cal = Calendar.getInstance()
        cal.set(year, Calendar.JANUARY, 1, 0, 0, 0)
        cal.set(Calendar.MILLISECOND, 0)
        val start = cal.timeInMillis.toDouble()
        cal.set(year + 1, Calendar.JANUARY, 1, 0, 0, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return start to cal.timeInMillis.toDouble()
    }

    fun addDaysKey(key: String, days: Int): String {
        val start = dayBounds(key).first
        val cal = Calendar.getInstance()
        cal.timeInMillis = start.toLong()
        cal.add(Calendar.DAY_OF_MONTH, days)
        return dateKey(cal.timeInMillis.toDouble())
    }

    fun weekStartKey(ms: Double): String {
        val cal = Calendar.getInstance()
        cal.timeInMillis = ms.toLong()
        val weekday = cal.get(Calendar.DAY_OF_WEEK)
        val sinceMonday = if (weekday == Calendar.SUNDAY) 6 else weekday - Calendar.MONDAY
        return addDaysKey(dateKey(ms), -sinceMonday)
    }

    fun money(n: Double): String {
        val rounded = kotlin.math.round(n * 100.0) / 100.0
        val formatter = NumberFormat.getCurrencyInstance(us)
        val abs = formatter.format(abs(rounded))
        return if (rounded < 0) "-$abs" else abs
    }

    fun cellMoney(n: Double): String {
        if (n < 0.5) return ""
        if (n >= 1000) {
            val k = n / 1000
            return if (k >= 10) "$${k.roundToInt()}k" else String.format(us, "$%.1fk", k)
        }
        if (n >= 10) return "$${n.roundToInt()}"
        val whole = abs(n % 1.0) < 0.05
        return if (whole) "$${n.roundToInt()}" else String.format(us, "$%.2f", n)
    }

    fun hoursLabel(ms: Double): String {
        val mins = maxOf(0, (ms / 60_000.0).roundToInt())
        val h = mins / 60
        val m = mins % 60
        if (h == 0) return "${m}m"
        return "${h}h ${String.format(us, "%02d", m)}m"
    }

    fun durationLabel(ms: Double): String {
        val mins = maxOf(0, (ms / 60_000.0).roundToInt())
        val h = mins / 60
        val m = mins % 60
        if (h <= 0) return "$m min"
        return "${h}h ${m}m"
    }

    fun stopwatch(ms: Double): String {
        val clamped = maxOf(0.0, ms)
        val total = (clamped / 1000).toInt()
        val hh = total / 3600
        val mm = (total % 3600) / 60
        val ss = total % 60
        val tenth = ((clamped % 1000) / 100).toInt()
        return String.format(us, "%02d:%02d:%02d.%d", hh, mm, ss, tenth)
    }

    fun clockTime(ms: Double): String {
        val formatter = SimpleDateFormat("h:mm a", us)
        return formatter.format(Date(ms.toLong()))
    }

    fun dayTitle(key: String): String {
        val formatter = SimpleDateFormat("EEEE, MMMM d", us)
        return formatter.format(Date(dayBounds(key).first.toLong()))
    }

    fun monthTitle(year: Int, month: Int): String {
        val cal = Calendar.getInstance()
        cal.set(year, month, 1)
        return SimpleDateFormat("MMMM yyyy", us).format(cal.time)
    }

    fun weekdayNarrow(ms: Double): String =
        SimpleDateFormat("EEEEE", us).format(Date(ms.toLong()))

    fun weekdayLong(ms: Double): String =
        SimpleDateFormat("EEEE", us).format(Date(ms.toLong()))

    fun parseMoney(raw: String): Double? {
        val cleaned = raw.replace(Regex("[$,\\s]"), "")
        val n = cleaned.toDoubleOrNull() ?: return null
        if (!n.isFinite() || n <= 0 || n > 100_000) return null
        return kotlin.math.round(n * 100.0) / 100.0
    }

    fun rateText(n: Double): String =
        if (n == n.toLong().toDouble()) "$${n.toInt()}" else money(n)

    fun secondsPerCent(rate: Double): Double? = if (rate <= 0) null else 36.0 / rate
}
