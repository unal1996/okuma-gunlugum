package com.example.okumagunlugum // ← BU SATIRI SİL, kendi projendeki "package ..." satırı kalsın

import android.content.Intent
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
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : ComponentActivity() {

    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingBackup: String? = null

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

        // Uygulama dışı linkler tarayıcıda açılsın
        web.webViewClient = object : WebViewClient() {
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
    }

    inner class Bridge {
        @JavascriptInterface
        fun saveBackup(name: String, data: String) {
            runOnUiThread {
                pendingBackup = data
                saveFile.launch(name)
            }
        }
    }
}
