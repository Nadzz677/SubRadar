package com.nadzz677.subradar

import android.content.Intent
import android.os.Bundle
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat
import org.json.JSONObject

class MainActivity : TauriActivity() {
  override val handleBackNavigation: Boolean = false
  private var appWebView: WebView? = null
  private lateinit var googleDriveAuth: GoogleDriveAuth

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
