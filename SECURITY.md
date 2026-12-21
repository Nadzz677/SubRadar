# Security Policy

Thank you for helping keep **SubRadar** safe and private.

## Reporting a Vulnerability

If you discover a security or privacy issue, please **do not** open a public issue with sensitive exploit details. Instead:

- Email **nadzhaa254@gmail.com** with steps to reproduce, or
- Use GitHub's private vulnerability reporting on [github.com/Nadzz677/SubRadar](https://github.com/Nadzz677/SubRadar/security).

We will review reports promptly and coordinate a fix before public disclosure.

## Security Design Summary

- Local-first SQLite storage with parameterized queries and atomic restore transactions.
- Strict `https://`-only URL validation (blocking `http://`, `javascript:`, `file:`, `data:`, control characters, and embedded credentials).
- Magic-byte verification for uploaded PNG, JPEG, and WebP logo images.
- Bounded `16 KB` linear-scan receipt text parser and `5 MB` backup import cap.
- Native Android OAuth 2.0 PKCE (S256) using Chrome Custom Tabs / system browser with Android Keystore (`AES-256-GCM`) encrypted token storage and minimal `drive.appdata` scope.
