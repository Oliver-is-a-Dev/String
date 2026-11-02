# Firebase connection status — 2 November 2026

## Connected

- Firebase project: `string-fapp` (String - FApp), Spark plan.
- Android registration: `com.string.app`, nickname String Android.
- `android/app/google-services.json` is the project's downloaded configuration, including Google OAuth clients.
- `.firebaserc` selects `string-fapp`.
- `src/services/auth.ts` uses this project's Web OAuth client ID.
- Firebase Authentication Email/Password and Google providers are enabled.
- Google consent project label is String. The account's business email is configured as support contact.
- Debug SHA-1 was registered from `android/app/debug.keystore`.
- Firestore Standard `(default)` database was created in `asia-southeast1` (Singapore).
- Repository Firestore rules were published in the console; the success notification and persisted rules were verified.
- Guest browsing now supports pull-to-refresh to retry loading public posts.
- All three composite indexes (posts, likes, chats) were created and verified Enabled.
- Live REST verification passed: unauthenticated public-post query succeeds (empty database), while unauthenticated users collection reads return HTTP 403.
- TypeScript, changed-file lint and all 16 Jest tests pass.

## Still required

1. Composite indexes are ready. Their definitions are versioned in `firestore.indexes.json`.
2. Alternatively authenticate Firebase CLI using your account, then deploy the repository rules and indexes with `firebase deploy --project string-fapp --only firestore:rules,firestore:indexes`. These rules include public-only guest reads.
3. Rebuild the Android app and test email registration, Google sign-in, and guest public browsing. Android Google-services processing and the full debug APK build passed. The APK installed and rendered on Pixel_7. Guest browsing successfully loaded the live empty Firestore feed (No public posts yet), and Create post displayed the sign-in/create-account gate. Email registration and interactive Google sign-in remain unverified. An initial Pixel Launcher not-responding dialog was recovered by closing the launcher.
4. Cloud Storage explicitly requires a Blaze billing account in this project. Cloud Functions deployment also requires billing. No billing change was made. The Gemini callable function is not deployed; do not put a Gemini key in the mobile source.
5. For a production release, register the release signing certificate fingerprints as well. The debug SHA-1 only covers builds signed by the current debug keystore.

The iOS Firebase configuration remains a placeholder. This setup connected Android only. Firebase client configuration identifies the project; database rules provide access control. Never commit service-account files or Gemini secrets.
