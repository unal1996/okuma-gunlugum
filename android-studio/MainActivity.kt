package com.example.okumagunlugum

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.content.ContentValues
import android.provider.MediaStore
import android.util.Base64
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.Charset
import java.util.concurrent.Executors

class MainActivity : ComponentActivity() {

    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingBackup: String? = null
    private val pool = Executors.newFixedThreadPool(6)
    private var pendingOpen: String? = null
    private var pendingProfile: String? = null
    private var pendingPng: ByteArray? = null

    // Paylaşım kartını kaydetmek için (eski Android sürümleri)
    private val savePng = registerForActivityResult(ActivityResultContracts.CreateDocument("image/png")) { uri ->
        val d = pendingPng
        pendingPng = null
        var ok = false
        if (uri != null && d != null) {
            try { contentResolver.openOutputStream(uri)?.use { it.write(d) }; ok = true } catch (_: Exception) {}
        }
        web.evaluateJavascript("window.__shareDone && window.__shareDone($ok, 'file')", null)
    }

    // Bildirim izni (Android 13 ve üstü)
    private val notifPerm = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        web.evaluateJavascript("window.onNotifPermission && window.onNotifPermission($granted)", null)
        Reminders.schedule(applicationContext)
    }

    // Kapak fotoğrafı ve yedek dosyası seçmek için
    private val pickFile = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        fileCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
        fileCallback = null
    }

    // Yedeği kaydetmek için ("Dosyalar" penceresi açılır)
    private val saveFile = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        val data = pendingBackup
        pendingBackup = null
        var ok = false
        if (uri != null && data != null) {
            try {
                contentResolver.openOutputStream(uri)?.use { it.write(data.toByteArray(Charsets.UTF_8)) }
                ok = true
            } catch (e: Exception) {
                Toast.makeText(this, "Yedek kaydedilemedi", Toast.LENGTH_LONG).show()
            }
        }
        web.evaluateJavascript("window.onAndroidBackupSaved && window.onAndroidBackupSaved($ok)", null)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = FrameLayout(this)
        root.setBackgroundColor(0xFFF5F7FB.toInt())
        web = WebView(this)
        root.addView(web)
        setContentView(root)

        // Durum çubuğu ve alt gezinme çubuğunun altına taşmasın
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            v.setPadding(b.left, b.top, b.right, b.bottom)
            insets
        }

        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true   // kayıtlar burada saklanıyor
        web.settings.allowFileAccess = true
        web.addJavascriptInterface(Bridge(), "OkumaAndroid")

        // Bildirime dokunarak açıldıysa ilgili sayfaya git
        pendingOpen = intent?.getStringExtra("open")
        pendingProfile = intent?.getStringExtra("profile")

        // Uygulama dışı linkler tarayıcıda açılsın
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String?) {
                pendingOpen?.let { openPage(it, pendingProfile) }
                pendingOpen = null
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.scheme == "file") return false
                try { startActivity(Intent(Intent.ACTION_VIEW, request.url)) } catch (_: Exception) {}
                return true
            }
        }

        // <input type="file"> için
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val image = params.acceptTypes.any { it.startsWith("image") }
                return try {
                    pickFile.launch(if (image) "image/*" else "*/*")
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }
        }

        // Geri tuşu: önce açık pencereyi kapat, ana sayfadaysa çık
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.onAndroidBack ? window.onAndroidBack() : false") { r ->
                    if (r != "true") finish()
                }
            }
        })

        web.loadUrl("file:///android_asset/index.html")
        Reminders.schedule(applicationContext)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        intent.getStringExtra("open")?.let { openPage(it, intent.getStringExtra("profile")) }
    }

    private fun openPage(target: String, profile: String?) {
        web.evaluateJavascript("window.onAndroidOpen && window.onAndroidOpen(${JSONObject.quote(target)}, ${JSONObject.quote(profile ?: "")})", null)
    }

    private fun notifAllowedNow(): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    // Kitapçı sayfasını indirir (Kitapyurdu, BKM, D&R, İdefix). Ayıklama app.js'te yapılır.
    private fun download(url: String): Triple<Boolean, String, String> {
        try {
            val u = URL(url)
            if (u.protocol != "https") return Triple(false, url, "")
            val c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = true
            c.connectTimeout = 10000
            c.readTimeout = 15000
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36")
            c.setRequestProperty("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
            c.setRequestProperty("Accept-Language", "tr-TR,tr;q=0.9,en;q=0.5")
            val code = c.responseCode
            val stream = (if (code in 200..299) c.inputStream else c.errorStream) ?: return Triple(false, url, "")
            val out = ByteArrayOutputStream()
            stream.use { s ->
                val buf = ByteArray(16384)
                while (out.size() < 3_000_000) {
                    val n = s.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                }
            }
            val cs = Regex("charset=([^;\\s]+)", RegexOption.IGNORE_CASE).find(c.contentType ?: "")?.groupValues?.get(1)
            val charset = try { if (cs != null) Charset.forName(cs.trim('"')) else Charsets.UTF_8 } catch (_: Exception) { Charsets.UTF_8 }
            return Triple(code in 200..299, c.url.toString(), String(out.toByteArray(), charset))
        } catch (e: Exception) {
            return Triple(false, url, "")
        }
    }

    // Kapak resmini indirir (kart oluşturmak ve kapak rengini bulmak için)
    private fun downloadBytes(url: String): Pair<ByteArray, String>? {
        try {
            val u = URL(url)
            if (u.protocol != "https" && u.protocol != "http") return null
            val c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = true
            c.connectTimeout = 10000
            c.readTimeout = 15000
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36")
            if (c.responseCode !in 200..299) return null
            val out = ByteArrayOutputStream()
            c.inputStream.use { s ->
                val buf = ByteArray(16384)
                while (out.size() < 4_000_000) {
                    val n = s.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                }
            }
            val type = (c.contentType ?: "image/jpeg").substringBefore(";").trim().ifEmpty { "image/jpeg" }
            return Pair(out.toByteArray(), type)
        } catch (e: Exception) {
            return null
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun fetchImage(id: String, url: String) {
            pool.execute {
                val r = downloadBytes(url)
                val data = if (r != null) "data:${r.second};base64," + Base64.encodeToString(r.first, Base64.NO_WRAP) else ""
                runOnUiThread { web.evaluateJavascript("window.__imgDone && window.__imgDone(${JSONObject.quote(id)}, ${JSONObject.quote(data)})", null) }
            }
        }

        // Kartı galeriye (Resimler/Okuma Günlüğüm) kaydeder ve paylaşım menüsünü açar
        @JavascriptInterface
        fun shareImage(dataUrl: String, name: String) {
            val bytes = try { Base64.decode(dataUrl.substringAfter(","), Base64.DEFAULT) } catch (e: Exception) { null }
            runOnUiThread {
                if (bytes == null) {
                    web.evaluateJavascript("window.__shareDone && window.__shareDone(false)", null)
                    return@runOnUiThread
                }
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        val values = ContentValues().apply {
                            put(MediaStore.Images.Media.DISPLAY_NAME, name)
                            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Okuma Günlüğüm")
                        }
                        val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                            ?: throw IllegalStateException("insert")
                        contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                        web.evaluateJavascript("window.__shareDone && window.__shareDone(true, 'gallery')", null)
                        val send = Intent(Intent.ACTION_SEND).apply {
                            type = "image/png"
                            putExtra(Intent.EXTRA_STREAM, uri)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivity(Intent.createChooser(send, "Paylaş"))
                        return@runOnUiThread
                    } catch (_: Exception) {}
                }
                pendingPng = bytes
                savePng.launch(name)
            }
        }


        @JavascriptInterface
        fun setReminderData(json: String) { Reminders.save(applicationContext, json) }

        @JavascriptInterface
        fun postNotif(title: String, text: String) { Reminders.show(applicationContext, 5, title, text, "home") }

        @JavascriptInterface
        fun removeReminder(id: String) { Reminders.remove(applicationContext, id) }

        @JavascriptInterface
        fun testNotify() {
            Reminders.show(applicationContext, 6, "Deneme bildirimi 📖", "Bildirimler çalışıyor. Hatırlatmalar her gün seçtiğin saatte gelecek.", "home")
        }

        @JavascriptInterface
        fun notifAllowed(): Boolean = notifAllowedNow()

        @JavascriptInterface
        fun requestNotif() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 && !notifAllowedNow()) notifPerm.launch(Manifest.permission.POST_NOTIFICATIONS)
                else web.evaluateJavascript("window.onNotifPermission && window.onNotifPermission(${notifAllowedNow()})", null)
            }
        }

        @JavascriptInterface
        fun httpGet(id: String, url: String) {
            pool.execute {
                val (ok, finalUrl, body) = download(url)
                val js = "window.__httpDone && window.__httpDone(${JSONObject.quote(id)}, $ok, ${JSONObject.quote(finalUrl)}, ${JSONObject.quote(body)})"
                runOnUiThread { web.evaluateJavascript(js, null) }
            }
        }


        @JavascriptInterface
        fun saveBackup(name: String, data: String) {
            runOnUiThread {
                pendingBackup = data
                saveFile.launch(name)
            }
        }
    }
}
