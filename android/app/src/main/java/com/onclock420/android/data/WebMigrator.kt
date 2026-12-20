package com.onclock420.android.data

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import java.io.ByteArrayInputStream
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine
import org.json.JSONTokener

object WebMigrator {
    suspend fun migrate(context: Context): SavedRecords? {
        for (origin in listOf("https://localhost/", "http://localhost/", "https://localhost/index.html")) {
            val raw = readOrigin(context, origin) ?: continue
            val parsed = JsonRecords.decode(raw) ?: JsonRecords.readBackup(raw)
            if (parsed != null && (parsed.shifts.isNotEmpty() || parsed.cash.isNotEmpty() || parsed.name.isNotEmpty())) {
                return parsed
            }
        }
        return null
    }

    @SuppressLint("SetJavaScriptEnabled")
    private suspend fun readOrigin(context: Context, origin: String): String? =
        suspendCancellableCoroutine { cont ->
            val main = Handler(Looper.getMainLooper())
            main.post {
                val webView = WebView(context.applicationContext)
                webView.settings.javaScriptEnabled = true
                webView.settings.domStorageEnabled = true
                var done = false
                fun finish(value: String?) {
                    if (done) return
                    done = true
                    webView.destroy()
                    if (cont.isActive) cont.resume(value)
                }
                webView.webViewClient = object : WebViewClient() {
                    override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse {
                        val html = "<html><body>restore</body></html>"
                        return WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(html.toByteArray()))
                    }

                    override fun onPageFinished(view: WebView?, url: String?) {
                        view?.evaluateJavascript(
                            "(function(){try{return localStorage.getItem('lotline-v1')||''}catch(e){return ''}})()",
                        ) { value ->
                            val text = decodeJsString(value)
                            if (text.isNotBlank()) finish(text) else finish(null)
                        }
                    }
                }
                webView.loadUrl(origin)
                main.postDelayed({ finish(null) }, 8_000)
                cont.invokeOnCancellation { main.post { finish(null) } }
            }
        }

    private fun decodeJsString(value: String?): String {
        if (value.isNullOrBlank() || value == "null") return ""
        return try {
            (JSONTokener(value).nextValue() as? String).orEmpty()
        } catch (_: Exception) {
            ""
        }
    }
}
