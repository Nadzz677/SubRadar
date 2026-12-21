package com.nadzz677.subradar

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.util.Base64
import androidx.browser.customtabs.CustomTabsIntent
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.Executors

/**
 * Privacy-first Google OAuth 2.0 (PKCE S256 via system browser / Custom Tabs)
 * and Google Drive appDataFolder REST API v3 sync manager.
 *
 * Scopes are strictly limited to: openid, email, and drive.appdata.
 * Tokens stay inside Android Keystore-encrypted storage and never enter WebView JS.
 */
class GoogleDriveAuth(
  private val activity: Activity,
  private val emitToWebView: (eventName: String, detailJson: String) -> Unit
) {
  private val store = SecureTokenStore(activity.applicationContext)
  private val executor = Executors.newSingleThreadExecutor()

  @Volatile private var pendingVerifier: String? = null
  @Volatile private var pendingState: String? = null
  @Volatile private var pendingClientId: String? = null

  fun getStatusJson(): String {
    val hasToken = !store.getSecret(KEY_ACCESS_TOKEN).isNullOrEmpty() ||
      !store.getSecret(KEY_REFRESH_TOKEN).isNullOrEmpty()
    val email = store.getPlainMeta(KEY_EMAIL)
    val lastSyncedAt = store.getPlainMeta(KEY_LAST_SYNCED_AT)
    return JSONObject().apply {
      put("signedIn", hasToken && !email.isNullOrBlank())
      put("email", if (hasToken && !email.isNullOrBlank()) email else JSONObject.NULL)
      put("lastSyncedAt", lastSyncedAt ?: JSONObject.NULL)
    }.toString()
  }

  fun startSignIn(clientId: String) {
    val trimmed = clientId.trim()
    if (trimmed.isEmpty()) {
      emitAuthResult(false, "Google sign-in is not configured for this build.")
      return
    }

    val verifier = generateRandomUrlSafe(64)
    val challenge = sha256Base64Url(verifier)
    val state = generateRandomUrlSafe(24)

    pendingVerifier = verifier
    pendingState = state
    pendingClientId = trimmed
    store.putPlainMeta(KEY_CLIENT_ID, trimmed)

    val authUri = Uri.parse(AUTH_ENDPOINT).buildUpon()
      .appendQueryParameter("client_id", trimmed)
      .appendQueryParameter("redirect_uri", REDIRECT_URI)
      .appendQueryParameter("response_type", "code")
      .appendQueryParameter("scope", SCOPES)
      .appendQueryParameter("code_challenge", challenge)
      .appendQueryParameter("code_challenge_method", "S256")
      .appendQueryParameter("state", state)
      .appendQueryParameter("access_type", "offline")
      .appendQueryParameter("prompt", "consent")
      .build()

    activity.runOnUiThread {
      try {
        val customTabs = CustomTabsIntent.Builder().setShowTitle(true).build()
        customTabs.launchUrl(activity, authUri)
      } catch (_: Exception) {
        try {
          val browserIntent = Intent(Intent.ACTION_VIEW, authUri).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
          }
          activity.startActivity(browserIntent)
        } catch (_: Exception) {
          emitAuthResult(false, "No browser app found to complete Google sign-in.")
        }
      }
    }
  }

  fun handleRedirectIntent(intent: Intent?): Boolean {
    val data = intent?.data ?: return false
    if (data.scheme != REDIRECT_SCHEME || data.path != REDIRECT_PATH) {
      return false
    }

    val error = data.getQueryParameter("error")
    if (!error.isNullOrBlank()) {
      clearPending()
      val msg = if (error == "access_denied") {
        "Sign-in was canceled."
      } else {
        "Google sign-in could not be completed."
      }
      emitAuthResult(false, msg)
      return true
    }

    val returnedState = data.getQueryParameter("state")
    val expectedState = pendingState
    val verifier = pendingVerifier
    val clientId = pendingClientId ?: store.getPlainMeta(KEY_CLIENT_ID)
    val code = data.getQueryParameter("code")
    clearPending()

    if (returnedState.isNullOrBlank() || returnedState != expectedState) {
      emitAuthResult(false, "Sign-in verification failed. Please try again.")
      return true
    }
    if (code.isNullOrBlank() || verifier.isNullOrBlank() || clientId.isNullOrBlank()) {
      emitAuthResult(false, "Incomplete sign-in response. Please try again.")
      return true
    }

    executor.execute {
      try {
        val form = buildFormBody(
          mapOf(
            "code" to code,
            "client_id" to clientId,
            "redirect_uri" to REDIRECT_URI,
            "grant_type" to "authorization_code",
            "code_verifier" to verifier
          )
        )
        val tokenResp = httpRequest(
          url = TOKEN_ENDPOINT,
          method = "POST",
          headers = mapOf("Content-Type" to "application/x-www-form-urlencoded"),
          body = form.toByteArray(Charsets.UTF_8)
        )
        if (tokenResp.code !in 200..299) {
          emitAuthResult(false, "Could not complete Google sign-in.")
          return@execute
        }

        val json = JSONObject(tokenResp.body)
        val accessToken = json.optString("access_token", "")
        val refreshToken = json.optString("refresh_token", "")
        val expiresIn = json.optLong("expires_in", 3500L)
        if (accessToken.isBlank()) {
          emitAuthResult(false, "Google did not return an access token.")
          return@execute
        }

        val expiresAtMs = System.currentTimeMillis() + (expiresIn.coerceAtLeast(60L) * 1000L)
        store.putSecret(KEY_ACCESS_TOKEN, accessToken)
        if (refreshToken.isNotBlank()) {
          store.putSecret(KEY_REFRESH_TOKEN, refreshToken)
        }
        store.putPlainMeta(KEY_EXPIRES_AT, expiresAtMs.toString())

        val email = fetchUserEmail(accessToken)
        if (email.isNullOrBlank()) {
          store.clearAll()
          emitAuthResult(false, "Could not read your Google account email.")
          return@execute
        }
        store.putPlainMeta(KEY_EMAIL, email)
        emitAuthResult(true, null)
      } catch (_: Exception) {
        emitAuthResult(false, "Network error while signing in. Please try again.")
      }
    }
    return true
  }

  fun uploadBackup(requestId: String, backupJson: String) {
    executor.execute {
      try {
        val payloadBytes = backupJson.toByteArray(Charsets.UTF_8)
        if (payloadBytes.size > MAX_BACKUP_BYTES) {
          emitSyncResult(requestId, false, "Backup is too large to sync.", null)
          return@execute
        }
        val token = getValidAccessToken()
          ?: run {
            emitSyncResult(requestId, false, "Please sign in to Google again.", null)
            return@execute
          }

        val existingFileId = findBackupFileId(token)
        val response = if (existingFileId == null) {
          val boundary = "subradar_${generateRandomUrlSafe(12)}"
          val metadata = JSONObject().apply {
            put("name", BACKUP_FILENAME)
            put("parents", org.json.JSONArray().put("appDataFolder"))
            put("mimeType", "application/json")
          }.toString()

          val multipart = buildString {
            append("--").append(boundary).append("\r\n")
            append("Content-Type: application/json; charset=UTF-8\r\n\r\n")
            append(metadata).append("\r\n")
            append("--").append(boundary).append("\r\n")
            append("Content-Type: application/json; charset=UTF-8\r\n\r\n")
            append(backupJson).append("\r\n")
            append("--").append(boundary).append("--\r\n")
          }

          httpRequest(
            url = "$DRIVE_UPLOAD_ENDPOINT?uploadType=multipart&fields=id,modifiedTime",
            method = "POST",
            headers = mapOf(
              "Authorization" to "Bearer $token",
              "Content-Type" to "multipart/related; boundary=$boundary"
            ),
            body = multipart.toByteArray(Charsets.UTF_8)
          )
        } else {
          httpRequest(
            url = "$DRIVE_UPLOAD_ENDPOINT/${Uri.encode(existingFileId)}?uploadType=media&fields=id,modifiedTime",
            method = "PATCH",
            headers = mapOf(
              "Authorization" to "Bearer $token",
              "Content-Type" to "application/json; charset=UTF-8"
            ),
            body = payloadBytes
          )
        }

        if (response.code !in 200..299) {
          emitSyncResult(requestId, false, "Could not upload backup to Google Drive.", null)
          return@execute
        }

        val nowIso = nowIsoUtc()
        store.putPlainMeta(KEY_LAST_SYNCED_AT, nowIso)
        emitSyncResult(requestId, true, null, null)
      } catch (_: Exception) {
        emitSyncResult(requestId, false, "Network error while syncing with Google Drive.", null)
      }
    }
  }

  fun downloadBackup(requestId: String) {
    executor.execute {
      try {
        val token = getValidAccessToken()
          ?: run {
            emitSyncResult(requestId, false, "Please sign in to Google again.", null)
            return@execute
          }

        val fileId = findBackupFileId(token)
        if (fileId == null) {
          emitSyncResult(requestId, false, "No backup found in your Google Drive yet.", null)
          return@execute
        }

        val response = httpRequest(
          url = "$DRIVE_FILES_ENDPOINT/${Uri.encode(fileId)}?alt=media",
          method = "GET",
          headers = mapOf("Authorization" to "Bearer $token"),
          body = null,
          maxBytes = MAX_BACKUP_BYTES
        )

        if (response.code !in 200..299) {
          emitSyncResult(requestId, false, "Could not download backup from Google Drive.", null)
          return@execute
        }

        store.putPlainMeta(KEY_LAST_SYNCED_AT, nowIsoUtc())
        emitSyncResult(requestId, true, null, response.body)
      } catch (_: Exception) {
        emitSyncResult(requestId, false, "Could not download backup from Google Drive.", null)
      }
    }
  }

  fun signOut(requestId: String) {
    executor.execute {
      val tokenToRevoke = store.getSecret(KEY_REFRESH_TOKEN) ?: store.getSecret(KEY_ACCESS_TOKEN)
      if (!tokenToRevoke.isNullOrBlank()) {
        try {
          val form = buildFormBody(mapOf("token" to tokenToRevoke))
          httpRequest(
            url = REVOKE_ENDPOINT,
            method = "POST",
            headers = mapOf("Content-Type" to "application/x-www-form-urlencoded"),
            body = form.toByteArray(Charsets.UTF_8)
          )
        } catch (_: Exception) {
          // Always clear local credentials even if device is offline.
        }
      }
      store.clearAll()
      emitSyncResult(requestId, true, null, null)
    }
  }

  private fun getValidAccessToken(): String? {
    val current = store.getSecret(KEY_ACCESS_TOKEN)
    val expiresAt = store.getPlainMeta(KEY_EXPIRES_AT)?.toLongOrNull() ?: 0L
    if (!current.isNullOrBlank() && System.currentTimeMillis() + 60_000L < expiresAt) {
      return current
    }

    val refreshToken = store.getSecret(KEY_REFRESH_TOKEN) ?: return current
    val clientId = store.getPlainMeta(KEY_CLIENT_ID) ?: return current
    val form = buildFormBody(
      mapOf(
        "client_id" to clientId,
        "refresh_token" to refreshToken,
        "grant_type" to "refresh_token"
      )
    )
    val resp = httpRequest(
      url = TOKEN_ENDPOINT,
      method = "POST",
      headers = mapOf("Content-Type" to "application/x-www-form-urlencoded"),
      body = form.toByteArray(Charsets.UTF_8)
    )
    if (resp.code !in 200..299) {
      return null
    }
    val json = JSONObject(resp.body)
    val nextAccess = json.optString("access_token", "")
    if (nextAccess.isBlank()) return null
    val expiresIn = json.optLong("expires_in", 3500L)
    store.putSecret(KEY_ACCESS_TOKEN, nextAccess)
    store.putPlainMeta(
      KEY_EXPIRES_AT,
      (System.currentTimeMillis() + expiresIn.coerceAtLeast(60L) * 1000L).toString()
    )
    return nextAccess
  }

  private fun fetchUserEmail(accessToken: String): String? {
    val resp = httpRequest(
      url = USERINFO_ENDPOINT,
      method = "GET",
      headers = mapOf("Authorization" to "Bearer $accessToken"),
      body = null
    )
    if (resp.code !in 200..299) return null
    return JSONObject(resp.body).optString("email", "").takeIf { it.isNotBlank() }
  }

  private fun findBackupFileId(accessToken: String): String? {
    val query = URLEncoder.encode("name='$BACKUP_FILENAME' and trashed=false", "UTF-8")
    val url = "$DRIVE_FILES_ENDPOINT?spaces=appDataFolder&q=$query&fields=files(id,modifiedTime)&pageSize=1"
    val resp = httpRequest(
      url = url,
      method = "GET",
      headers = mapOf("Authorization" to "Bearer $accessToken"),
      body = null
    )
    if (resp.code !in 200..299) {
      throw IllegalStateException("Drive list failed with HTTP ${resp.code}")
    }
    val files = JSONObject(resp.body).optJSONArray("files") ?: return null
    if (files.length() == 0) return null
    return files.getJSONObject(0).optString("id", "").takeIf { it.isNotBlank() }
  }

  private fun emitAuthResult(ok: Boolean, error: String?) {
    val detail = JSONObject().apply {
      put("ok", ok)
      put("error", error ?: JSONObject.NULL)
      put("status", JSONObject(getStatusJson()))
    }.toString()
    emitToWebView("subradar-google-auth", detail)
  }

  private fun emitSyncResult(requestId: String, ok: Boolean, error: String?, data: String?) {
    val detail = JSONObject().apply {
      put("requestId", requestId)
      put("ok", ok)
      put("error", error ?: JSONObject.NULL)
      put("data", data ?: JSONObject.NULL)
      put("status", JSONObject(getStatusJson()))
    }.toString()
    emitToWebView("subradar-google-sync", detail)
  }

  private fun clearPending() {
    pendingVerifier = null
    pendingState = null
    pendingClientId = null
  }

  private data class HttpResponse(val code: Int, val body: String)

  private fun httpRequest(
    url: String,
    method: String,
    headers: Map<String, String>,
    body: ByteArray?,
    maxBytes: Int = 256 * 1024
  ): HttpResponse {
    require(url.startsWith("https://")) { "Only HTTPS requests are permitted." }
    val conn = (URL(url).openConnection() as HttpURLConnection).apply {
      requestMethod = method
      connectTimeout = 15_000
      readTimeout = 20_000
      instanceFollowRedirects = false
      doInput = true
      headers.forEach { (k, v) -> setRequestProperty(k, v) }
      if (body != null) {
        doOutput = true
        setFixedLengthStreamingMode(body.size)
      }
    }

    try {
      if (body != null) {
        conn.outputStream.use { it.write(body) }
      }
      val code = conn.responseCode
      val stream = if (code in 200..299) conn.inputStream else conn.errorStream
      val text = if (stream != null) {
        readBounded(stream, maxBytes)
      } else {
        ""
      }
      return HttpResponse(code, text)
    } finally {
      conn.disconnect()
    }
  }

  private fun readBounded(stream: java.io.InputStream, maxBytes: Int): String {
    BufferedInputStream(stream).use { input ->
      val out = ByteArrayOutputStream()
      val buf = ByteArray(8192)
      var total = 0
      while (true) {
        val read = input.read(buf)
        if (read == -1) break
        total += read
        if (total > maxBytes) {
          throw IllegalStateException("Response exceeds maximum allowed size.")
        }
        out.write(buf, 0, read)
      }
      return out.toString("UTF-8")
    }
  }

  private fun buildFormBody(params: Map<String, String>): String =
    params.entries.joinToString("&") { (k, v) ->
      "${URLEncoder.encode(k, "UTF-8")}=${URLEncoder.encode(v, "UTF-8")}"
    }

  private fun generateRandomUrlSafe(byteCount: Int): String {
    val bytes = ByteArray(byteCount)
    SecureRandom().nextBytes(bytes)
    return Base64.encodeToString(bytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
  }

  private fun sha256Base64Url(input: String): String {
    val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.US_ASCII))
    return Base64.encodeToString(digest, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
  }

  private fun nowIsoUtc(): String {
    val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
    fmt.timeZone = TimeZone.getTimeZone("UTC")
    return fmt.format(Date())
  }

  companion object {
    private const val REDIRECT_SCHEME = "com.nadzz677.subradar"
    private const val REDIRECT_PATH = "/oauth2redirect"
    private const val REDIRECT_URI = "$REDIRECT_SCHEME:$REDIRECT_PATH"
    private const val SCOPES = "openid email https://www.googleapis.com/auth/drive.appdata"
    private const val AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
    private const val TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
    private const val REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke"
    private const val USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo"
    private const val DRIVE_FILES_ENDPOINT = "https://www.googleapis.com/drive/v3/files"
    private const val DRIVE_UPLOAD_ENDPOINT = "https://www.googleapis.com/upload/drive/v3/files"
    private const val BACKUP_FILENAME = "subradar-backup.json"
    private const val MAX_BACKUP_BYTES = 5 * 1024 * 1024

    private const val KEY_ACCESS_TOKEN = "access_token"
    private const val KEY_REFRESH_TOKEN = "refresh_token"
    private const val KEY_EXPIRES_AT = "expires_at_ms"
    private const val KEY_EMAIL = "email"
    private const val KEY_LAST_SYNCED_AT = "last_synced_at"
    private const val KEY_CLIENT_ID = "client_id"
  }
}
