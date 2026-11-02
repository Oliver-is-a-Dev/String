# Keep Android build storage on B:

This checkout lives on B:. The Windows Gradle wrapper now loads `scripts/windows-build-env.cmd` before starting Java. It sets these values only for the current process and its children; it does not modify Windows environment settings or move/delete existing files.

| Data | Location |
| --- | --- |
| Gradle distributions, dependency cache, transforms and daemon logs | `String/.gradle-user` |
| Java temporary files and child-process TEMP/TMP | `String/.temp` |
| Gradle project state | `String/android/.gradle` |
| App build outputs | `String/android/app/build` |
| Native CMake output | `String/android/app/.cxx` and app build intermediates |
| Native dependency build output | Library directories under `String/node_modules` |

All paths derive from the checkout, so they remain on B: while the checkout is on B:. Existing `.gradle-user` and `.temp` are reused and gitignored. The wrapper intentionally overrides a global GRADLE_USER_HOME for this project.

## Command-line builds

From the project root:

```powershell
.\android\gradlew.bat -p android :app:assembleDebug
```

`npm run android` uses the same Windows wrapper. Direct calls to a separate `gradle.exe` bypass this configuration.

Verify the actual daemon paths and build:

```powershell
.\android\gradlew.bat -p android -I '../scripts/verify-build-storage.gradle' :app:assembleDebug --console=plain
```

The verification script asserts that Gradle user home and Java temporary storage match the checkout directories. On 3 November 2026 this command passed: BUILD SUCCESSFUL in 25s, 264 tasks (4 executed, 260 up-to-date). This was an incremental build, not a clean rebuild. The APK remains at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Android Studio

Android Studio uses the Gradle Tooling API rather than executing `gradlew.bat`, so a wrapper-only change cannot configure the IDE.

1. Close **all** Android Studio windows first. An existing Studio process will retain its previous environment.
2. Run `scripts\android-studio.cmd`. It launches the `android` project with the same B: cache/temp settings. If Studio is installed elsewhere, pass its executable path, for example:
   `scripts\android-studio.cmd "D:\Apps\Android Studio\bin\studio64.exe"`.
3. In Settings > Build, Execution, Deployment > Build Tools > Gradle, ensure **Gradle user home** is `B:\OBSIMEM\Memory of Cheese\String\.gradle-user` if the IDE has an explicit override. Keep the project Gradle wrapper selected.
4. Sync, then build. The launcher needs to be used again on subsequent Studio starts to inherit TEMP/TMP and Java temp. Launching Studio from its ordinary shortcut does not apply this environment.

## What remains on C:

The existing Android SDK is `C:\Users\kayel\AppData\Local\Android\Sdk`; it is not moved. SDK Manager downloads and SDK/NDK installs can still write there. The configured JDK also stays on C:. Studio's own indexes/logs, emulator images and AVD data, Windows caches/pagefile, and tools started outside this launcher can still use C:. This setup redirects project build storage; it does not promise zero C: usage.

Moving SDK/AVD/IDE storage is a separate operation requiring its own path changes and validation. Do not delete the old global Gradle cache merely because this build succeeds; other projects may still use it.

## Verification checklist

- [x] Project Gradle cache and Java temporary directory assertions passed on B:.
- [x] Command-line debug APK build passed (incremental build).
- [x] Existing Android Studio executable found at its default installed path.
- [x] Launcher opened Android Studio with the project environment.
- [ ] Build from Android Studio's GUI: not verified. Computer Use app approval timed out before the build action could be performed.
- [ ] Confirm any explicit Studio Gradle-user-home setting matches the B: path above.

For the remaining GUI check, open the Android project, let sync finish, select **Build > Make Project** (or the equivalent build action in your Studio version), and confirm Build Output says **BUILD SUCCESSFUL**. Do not treat merely launching the IDE as a successful GUI build.
