# Mobile services research

Checked 1 November 2026 against official documentation. Confirm versions and billing before deployment.

- [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/) describes the Firebase JavaScript SDK and React Native Firebase options. The JavaScript SDK can be configured with a Firebase web app's project configuration.
- [Firebase Auth reference](https://firebase.google.com/docs/reference/js/auth) documents `initializeAuth` and `getReactNativePersistence` with AsyncStorage for persistent React Native sign-in state.
- [Expo Google authentication guide](https://docs.expo.dev/guides/google-authentication/) describes native Google sign-in and says it needs a development build, not Expo Go. Android configuration requires the appropriate signing certificate SHA-1 fingerprints; development and Play signing certificates may differ.
- [Expo OAuth guide](https://docs.expo.dev/guides/authentication/) says custom OAuth redirects likewise require a development build. Keep OAuth client secrets on a server, not in a mobile app.
- [Firebase callable functions](https://firebase.google.com/docs/functions/callable) automatically include available Firebase Auth and App Check tokens and validate auth tokens. Require a signed-in user in the callable, validate input, and apply usage limits. Enable App Check before launch.
- [Gemini API getting started](https://ai.google.dev/gemini-api/docs/get-started) explains creating an API key and calling Gemini. [Google's key safety guidance](https://ai.google.dev/gemini-api/docs/api-key) says to keep keys confidential and use server-side calls for production. Store the key as a server secret, never in the app bundle.
- [Firebase App Check](https://firebase.google.com/docs/app-check) complements user authentication and supports callable functions; it does not replace authorization or abuse controls.
