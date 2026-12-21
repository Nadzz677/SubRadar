package com.nadzz677.subradar

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.WindowCompat
import org.json.JSONObject
import java.util.concurrent.Executors

class MainActivity : TauriActivity() {
  override val handleBackNavigation: Boolean = false
  private var appWebView: WebView? = null
  private lateinit var googleDriveAuth: GoogleDriveAuth
  private val ioExecutor = Executors.newSingleThreadExecutor()

  @Volatile private var pendingBackupRequestId: String? = null
  @Volatile private var pendingBackupBytes: ByteArray? = null

  private val createBackupLauncher = registerForActivityResult(
    ActivityResultContracts.CreateDocument("application/json")
  ) { uri: Uri? ->
    val requestId = pendingBackupRequestId
    val bytes = pendingBackupBytes
    pendingBackupRequestId = null
    pendingBackupBytes = null
    if (requestId == null) return@registerForActivityResult
    if (uri == null || bytes == null) {
      emitBackupSaveResult(requestId, false, true, null)
      return@registerForActivityResult
    }
    ioExecutor.execute {
      try {
        contentResolver.openOutputStream(uri)?.use { stream ->
          stream.write(bytes)
          stream.flush()
        } ?: throw IllegalStateException("Could not open selected location.")
        emitBackupSaveResult(requestId, true, false, null)
      } catch (_: Exception) {
        emitBackupSaveResult(requestId, false, false, "Could not save backup file there.")
      }
    }
  }

  private fun emitBackupSaveResult(requestId: String, ok: Boolean, canceled: Boolean, error: String?) {
    val detail = JSONObject().apply {
      put("requestId", requestId)
      put("ok", ok)
      put("canceled", canceled)
      put("error", error ?: JSONObject.NULL)
    }.toString()
    emitWebViewEvent("subradar-backup-save", detail)
  }

  private inner class SubRadarBridge {
    @JavascriptInterface
    fun exitApp() {
      runOnUiThread {
        finish()
      }
    }

    @JavascriptInterface
    fun setSystemBarTheme(isLight: Boolean) {
      runOnUiThread {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = isLight
        controller.isAppearanceLightNavigationBars = isLight
      }
    }

    @JavascriptInterface
    fun hapticTick() {
      runOnUiThread {
        window.decorView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
      }
    }

    @JavascriptInterface
    fun saveBackupFile(requestId: String, fileName: String, content: String) {
      val bytes = content.toByteArray(Charsets.UTF_8)
      if (bytes.size > 5 * 1024 * 1024) {
        emitBackupSaveResult(requestId, false, false, "Backup file is too large to save.")
        return
      }
      val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "subradar-backup.json" }
      runOnUiThread {
        pendingBackupRequestId = requestId
        pendingBackupBytes = bytes
        try {
          createBackupLauncher.launch(safeName)
        } catch (_: Exception) {
          pendingBackupRequestId = null
          pendingBackupBytes = null
          emitBackupSaveResult(requestId, false, false, "No file manager available to save backup.")
        }
      }
    }

    @JavascriptInterface
    fun getGoogleAuthStatus(): String = googleDriveAuth.getStatusJson()

    @JavascriptInterface
    fun startGoogleSignIn(clientId: String) {
      googleDriveAuth.startSignIn(clientId)
    }

    @JavascriptInterface
    fun uploadDriveBackup(requestId: String, backupJson: String) {
      googleDriveAuth.uploadBackup(requestId, backupJson)
    }

    @JavascriptInterface
    fun downloadDriveBackup(requestId: String) {
      googleDriveAuth.downloadBackup(requestId)
    }

    @JavascriptInterface
    fun signOutGoogle(requestId: String) {
      googleDriveAuth.signOut(requestId)
    }
  }

  private fun emitWebViewEvent(eventName: String, detailJson: String) {
    val safeName = JSONObject.quote(eventName)
    val safePayload = JSONObject.quote(detailJson)
    val webView = appWebView ?: return
    webView.post {
      webView.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent($safeName, { detail: JSON.parse($safePayload) }));",
        null
      )
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    appWebView = webView
    webView.overScrollMode = View.OVER_SCROLL_NEVER
    webView.addJavascriptInterface(SubRadarBridge(), "SubRadarAndroid")
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    googleDriveAuth = GoogleDriveAuth(this, ::emitWebViewEvent)
    googleDriveAuth.handleRedirectIntent(intent)

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          val webView = appWebView
          if (webView != null) {
            webView.post {
              webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('subradar-back'));",
                null
              )
            }
          } else {
            finish()
          }
        }
      }
    )
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    googleDriveAuth.handleRedirectIntent(intent)
  }
}
