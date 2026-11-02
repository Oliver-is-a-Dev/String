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

## Still required

1. Complete the three composite indexes from `firestore.indexes.json`; their creation is not yet verified. In Firebase Console > Firestore > Indexes, create posts (authorId ascending, createdAt descending; Collection), likes (uid ascending, createdAt descending; Collection group), and chats (participants Array contains, lastMessageAt descending; Collection).
2. Alternatively authenticate Firebase CLI using your account, then deploy the repository rules and indexes with `firebase deploy --project string-fapp --only firestore:rules,firestore:indexes`. These rules include public-only guest reads.
3. Rebuild the Android app and test email registration, Google sign-in, and guest public browsing. End-to-end live authentication and browsing are not verified yet. Android Google-services processing has passed.
4. Cloud Storage and Cloud Functions may require a billing upgrade. No billing change was made. The Gemini callable function is not deployed; do not put a Gemini key in the mobile source.
5. For a production release, register the release signing certificate fingerprints as well. The debug SHA-1 only covers builds signed by the current debug keystore.

The iOS Firebase configuration remains a placeholder. This setup connected Android only. Firebase client configuration identifies the project; database rules provide access control. Never commit service-account files or Gemini secrets.
