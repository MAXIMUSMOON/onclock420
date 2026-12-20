package com.onclock420.android.update

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONObject

data class AndroidRelease(
    val versionCode: Int,
    val versionName: String,
    val apkUrl: String,
    val notes: String,
)

data class UpdateState(
    val currentName: String = "",
    val currentCode: Int = 0,
    val release: AndroidRelease? = null,
    val checking: Boolean = false,
    val installing: Boolean = false,
    val progress: Int = 0,
    val message: String = "",
) {
    val available: Boolean
        get() = release != null && release.versionCode > currentCode
}

object AppUpdater {
    const val VERSION_URL =
        "https://raw.githubusercontent.com/MAXIMUSMOON/onclock420/main/public/android-version.json"
    private const val ALLOWED_PREFIX = "https://github.com/MAXIMUSMOON/onclock420/"
    private const val ALLOWED_RAW_PREFIX = "https://raw.githubusercontent.com/MAXIMUSMOON/onclock420/"

    fun currentVersion(context: Context): Pair<String, Int> {
        return try {
            val info = context.packageManager.getPackageInfo(context.packageName, 0)
            val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode.toInt() else {
                @Suppress("DEPRECATION")
                info.versionCode
            }
            (info.versionName ?: "") to code
        } catch (_: PackageManager.NameNotFoundException) {
            "" to 0
        }
    }

    fun fetchRelease(): AndroidRelease? {
        val connection = (URL("$VERSION_URL?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection)
        connection.connectTimeout = 15_000
        connection.readTimeout = 20_000
        connection.instanceFollowRedirects = true
        connection.setRequestProperty("Cache-Control", "no-cache")
        connection.setRequestProperty("Accept", "application/json")
        return try {
            if (connection.responseCode !in 200..299) return null
            parseRelease(connection.inputStream.bufferedReader().readText())
        } catch (_: Exception) {
            null
        } finally {
            connection.disconnect()
        }
    }

    fun parseRelease(raw: String): AndroidRelease? {
        return try {
            val data = JSONObject(raw)
            val versionCode = data.optInt("versionCode", 0)
            val versionName = data.optString("versionName").trim()
            val apkUrl = data.optString("apkUrl").trim()
            val notes = data.optString("notes").trim()
            if (versionCode < 1 || versionName.isEmpty() || apkUrl.isEmpty()) null
            else AndroidRelease(versionCode, versionName, apkUrl, notes)
        } catch (_: Exception) {
            null
        }
    }

    fun allowedUrl(url: String): Boolean =
        url.startsWith(ALLOWED_PREFIX) || url.startsWith(ALLOWED_RAW_PREFIX)

    fun downloadApk(context: Context, url: String, onProgress: (Int) -> Unit): File {
        if (!allowedUrl(url)) throw IllegalArgumentException("That update link is not allowed.")
        val connection = (URL(url).openConnection() as HttpURLConnection)
        connection.connectTimeout = 15_000
        connection.readTimeout = 60_000
        connection.instanceFollowRedirects = true
        connection.setRequestProperty("Cache-Control", "no-cache")
        try {
            if (connection.responseCode !in 200..299) throw Exception("Download failed")
            val total = connection.contentLength
            val apk = File(context.cacheDir, "onclock-update.apk")
            connection.inputStream.use { input ->
                FileOutputStream(apk).use { output ->
                    val buffer = ByteArray(8192)
                    var received = 0
                    var last = -1
                    while (true) {
                        val read = input.read(buffer)
                        if (read < 0) break
                        output.write(buffer, 0, read)
                        received += read
                        if (total > 0) {
                            val percent = minOf(99, received * 100 / total)
                            if (percent != last) {
                                last = percent
                                onProgress(percent)
                            }
                        }
                    }
                }
            }
            return apk
        } finally {
            connection.disconnect()
        }
    }

    fun openInstaller(context: Context, apk: File): String {
        if (Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
            val settings = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}"),
            ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(settings)
            return "Allow installs from onClock420, then tap Update now again."
        }
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", apk)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return "Android will ask you to confirm the install."
    }
}
