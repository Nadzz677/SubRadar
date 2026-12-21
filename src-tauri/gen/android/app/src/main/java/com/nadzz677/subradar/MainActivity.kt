package com.nadzz677.subradar

import android.os.Bundle
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat

class MainActivity : TauriActivity() {
  override val handleBackNavigation: Boolean = false
  private var appWebView: WebView? = null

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
}
