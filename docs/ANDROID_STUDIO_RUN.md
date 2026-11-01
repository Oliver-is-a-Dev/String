# Android Studio build and run

Open `String/android` using Android Studio **File > Open**, not the repository root. The root `.idea` configuration was a plain Java module and did not import the Android Gradle project.

1. Wait for Gradle sync. Select the `app` run configuration and an emulator.
2. In a terminal at `String`, run `npm start` and keep it running. Debug builds load JavaScript from Metro; installing the APK alone is insufficient.
3. Run `adb reverse tcp:8081 tcp:8081` for the selected device (add `-s DEVICE_ID` when multiple devices are connected).
4. Click Run in Android Studio. Allow the development connection permission if Android asks.

Command-line equivalent from the repository root: start Metro, then run `npm run android` in a second terminal.

## Earlier Harbor-template diagnosis

On 1 November 2026, `android/gradlew.bat assembleDebug --console=plain --stacktrace` completed successfully in 1 minute 11 seconds. The resulting `android/app/build/outputs/apk/debug/app-debug.apk` installed and launched on the Pixel_7 emulator.

The first JavaScript bundle failed with `FATAL ERROR: Zone Allocation failed - process out of memory` after Metro launched many worker processes alongside Android Studio and the emulator. `metro.config.js` now limits workers to two. Repeating startup successfully bundled JavaScript and rendered the onboarding screen (Next and I already have an account).

The test above was performed before the String rename. The renamed application still needs a fresh build and launch test. It does not verify Firebase credentials, Google sign-in, Gemini deployment, or every signed-in flow. Gradle deprecation warnings and cross-drive hard-link fallback warnings did not prevent the build.
