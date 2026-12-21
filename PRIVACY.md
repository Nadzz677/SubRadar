# Privacy Policy for SubRadar

**Last updated:** December 22, 2026

SubRadar ("the app") is a private, local-first subscription and free-trial tracker developed by **Nadzz677**. Your privacy is a core part of how SubRadar is built.

---

## 1. On-Device Data Storage

By default, **all of your data stays exclusively on your device**:

- Subscription names, prices, currencies, billing cycles, renewal dates, and notes
- Custom reminder schedules and alert history
- Custom service logo photos selected from your device
- Theme and display preferences

SubRadar requires **no account or login** to use core features, connects to **no bank, card, or email inbox**, shows **no advertising**, and collects **no analytics or telemetry**.

---

## 2. Pasted Receipt Text

When you use the optional **Paste Email** feature to prefill a plan, the text is read **locally on your phone**. Raw email text is never transmitted to any server and is discarded when you leave the form.

---

## 3. Optional Google Drive Backup

SubRadar offers an optional **Google Drive backup** feature so you can save and restore your own backup file across devices.

- **Permissions (Scopes) Requested:**
  - `openid` and `email` — solely to display which Google account is connected in Settings.
  - `https://www.googleapis.com/auth/drive.appdata` — a non-sensitive scope that lets SubRadar read and write **only its own hidden backup file (`subradar-backup.json`)** inside your Google Drive's app-private data folder. SubRadar **cannot** view, read, modify, or delete any other files in your Google Drive.
- **Token Security:** OAuth tokens are obtained using PKCE (S256) in your system browser / Chrome Custom Tabs and stored only in hardware-backed Android Keystore-encrypted storage on your device. They are never sent to any developer server.
- **Google API Limited Use Disclosure:** SubRadar's use and transfer of information received from Google APIs will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the **Limited Use** requirements. SubRadar never sells, shares, or uses Google user data for advertising, tracking, or training AI models.

---

## 4. Permissions & External Links

- **Notifications:** Used strictly to deliver the local trial and renewal reminders you choose.
- **External Links:** Tapping a cancel or support link opens only validated `https://` web pages in your device's default browser.

---

## 5. Data Export, Retention & Deletion

- **Export:** You can export a local JSON copy of all your data anytime from **Settings → Backup**.
- **Delete Local Data:** Remove individual plans inside **Plan Details**, clear alert history in **Alerts**, or uninstall the app / clear app storage to delete all local data permanently.
- **Disconnect Google Drive & Revoke Access:** Tap **Sign out** in **Settings → Backup** to revoke SubRadar's access token and clear stored credentials. You can also revoke access anytime from your [Google Account Permissions](https://myaccount.google.com/permissions) page, or delete the hidden backup file under **Google Drive → Settings → Manage apps → SubRadar**.

---

## 6. Contact

If you have questions about this Privacy Policy, please reach out or open an issue at:

- **GitHub:** [github.com/Nadzz677/SubRadar](https://github.com/Nadzz677/SubRadar)
- **Email:** nadzhaa254@gmail.com
