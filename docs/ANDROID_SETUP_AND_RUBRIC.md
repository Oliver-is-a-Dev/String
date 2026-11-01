> The included Android Firebase file is a placeholder. Replace it with your own configuration before testing live services. The iOS Firebase plist is from the template and must also be replaced.

# Android setup and presentation guide

This project is a React Native CLI app. Open the `String` folder in Antigravity IDE using **File > Open Folder**. `B:\Antigravity IDE` is the IDE installation, not the project folder. Run commands below in the IDE terminal. Never paste your Gemini key into chat or mobile source code.

## 1. Prepare Android

1. Install Node.js supported by `package.json` (22.11 or later), JDK 17 and Android Studio. In Android Studio > SDK Manager, install Android SDK Platform 37, Android SDK Build-Tools 37.0.0, Android SDK Platform-Tools, and NDK 27.1.12297006. These versions come from `android/build.gradle`. Create an Android Virtual Device in Device Manager, or use a physical Android phone. See [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment).
2. Open a terminal at the project root and run `npm ci`.
3. Start an Android emulator or connect a phone with USB debugging. Run `adb devices` and confirm its status is `device`. If Windows cannot find `adb`, add your Android SDK `platform-tools` folder to `Path` and reopen the terminal. This Windows guide targets Android; building iOS requires a Mac and Xcode.

## 2. Connect your Firebase project

1. Create a project in [Firebase console](https://console.firebase.google.com/). Add an Android app with package name `com.string.app` (see `android/app/build.gradle`). If you change the package name, update the Android project consistently first.
2. Download your project's `google-services.json`. Replace `android/app/google-services.json` with it. This file is tracked in the original repository: review it before committing or sharing. Firebase configuration is not a server secret; secure your data with rules.
3. In Authentication > Sign-in method, enable Email/Password and Google. In Firestore Database, create a database. Enable Cloud Storage if you need image uploads. Select a suitable location and review billing requirements.
4. Install Firebase CLI and sign in: `npm install -g firebase-tools`, then `firebase login`. Run `firebase use --add` and select your own project. Check `firebase projects:list` and `.firebaserc` before any deployment: the cloned project initially points to the original owner's project.
5. Review `firestore.rules`, `firestore.indexes.json`, and `storage.rules` for your intended data access. Deploy only after reviewing: `firebase deploy --only firestore:rules,firestore:indexes,storage`. Rules and indexes affect your selected Firebase project.

## 3. Enable Google sign-in

1. In a terminal at the project root, run `cd android`, then `.\gradlew signingReport`. Copy the SHA-1 for the debug signing variant. Run `cd ..` afterward. Use the release and Play App Signing fingerprints for production builds as applicable.
2. In Firebase console, Project settings > Your apps > Android app, add the SHA-1. Enable Google sign-in and set the required support email. Download `google-services.json` again and replace the Android file.
3. Find the **Web client ID** in Google Cloud Console > APIs & Services > Credentials, or in the downloaded JSON under an OAuth client with `client_type` 3. Replace `webClientId` in `src/services/auth.ts` with your project's web client ID. Do not use the Android client ID or a client secret.
4. Rebuild the app. Sign in with a Google account and confirm the user appears in Firebase Authentication. If it fails, check the package name, SHA-1, web client ID and enabled sign-in provider.

## 4. Connect Gemini Flash

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey). Keep it private. Revoke any credential exposed in the original repository and create a new one if you own it.
2. Firebase Cloud Functions deployment requires the Blaze plan and can incur charges. Review [Firebase pricing](https://firebase.google.com/pricing) and [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), then set budgets and service quotas.
3. From the project root, verify `firebase use` selects your project. Use Node.js 22 for Cloud Functions, matching `functions/package.json`. Run `cd functions`, `npm ci`, and `npm run build`; then `cd ..`.
4. Run `firebase functions:secrets:set AI_API_KEY` and enter your key when prompted. Do not put it in source code, an `.env` bundled with the app, or a screenshot.
5. Check the Flash model name in `functions/src/index.ts` against [Google's current models](https://ai.google.dev/gemini-api/docs/models), and update it if unavailable to your account. Run `firebase deploy --only functions:aiComplete`. The app sends AI requests to this callable function; it requires Firebase sign-in.
6. Start the app, sign in and send a question in the AI tab. A failure should be shown to the user. Check `firebase functions:log` for deployment or service errors. AI output can be wrong; verify important claims.
7. The function limits each signed-in user to 10 requests per minute using Firestore. Before public use, configure and enforce Firebase App Check, review this limit, and set spending controls. App Check is not yet enforced. Review what user content is sent to the model and obtain appropriate consent.

## 5. Run and check

1. In one terminal, run `npm start`. In a second, run `npm run android`. Native configuration changes require a rebuild.
2. Test email sign-up, Google sign-in, creating a post, viewing the feed, profile, and the AI tab. Test sign-out and restart. Check Firestore and Storage rules with the Firebase Emulator Suite before exposing real data.
3. To inspect the seeded offline demonstration, set `DEMO_MODE` to `true` in `src/config.ts`. Demo data and answers are simulated and do not prove Firebase or Gemini works.

## Common problems

- **SDK location not found:** Set `ANDROID_HOME` to the Android SDK location shown in Android Studio > SDK Manager. Reopen the terminal. Do not commit machine-specific paths in `android/local.properties`.
- **Google sign-in fails:** Check the debug SHA-1, package name, Google provider, and Web client ID. Download the JSON again after changing Firebase settings, then rebuild the app.
- **AI request fails:** Check that the user is signed in, the Firebase CLI points to your project, billing is enabled, the function is deployed, the secret exists, and the model is available. Check function logs without sharing secrets.
- **Data access denied:** Review the signed-in user and Firestore or Storage rules. Do not make the database public to work around a permissions error.

## Presentation rubric checklist

The attached rubric grades a PowerPoint/Canva presentation, not the app. This checklist supports a target of at least 4, but no grade can be guaranteed.

- **Organization:** Use a logical sequence: problem, audience, app features, architecture, live demo, setup, limitations and conclusion. Prepare the number of slides your instructor requires.
- **Content:** Explain what is implemented and tested. Label demo data, unfinished features and any service setup honestly. Verify claims and cite official sources.
- **Multimedia design:** Use legible screenshots of your own app and a short demo video where useful. Keep each slide uncluttered; use readable text, meaningful visuals and limited animation.
- **Overall appearance:** Use consistent fonts, colors, spacing and alignment across slides. Check contrast and proofread on a projector-sized screen.
- **Punctuality:** Submit by the instructor's deadline. A 4 on this rubric corresponds to one day late; on time targets 5.

No presentation file has been created or graded. Have a reviewer use the actual rubric before submission.

## Presentation self-check before submitting

| Rubric criterion | Evidence to check for a target of 4 or above | Status |
| --- | --- | --- |
| Organization | Slides flow logically, tools are used correctly, slide count meets the instructor's requirement, and the presentation holds attention. | Not assessed: presentation not supplied. |
| Content | Claims are accurate and arranged in a logical order that the audience can follow. | Not assessed: presentation not supplied. |
| Multimedia design | Relevant images, video, text, audio and animation are appropriate; slides are not cluttered. | Not assessed: presentation not supplied. |
| Overall appearance | Font, color, graphics and effects are used consistently to enhance every slide. | Not assessed: presentation not supplied. |
| Punctuality | Submit on time for 5, or within one day after the deadline for the rubric's 4. | Depends on actual submission time. |

Ask a reviewer to score the completed slides against the attached rubric. The checklist is not a grade or guarantee. Capture actual app screenshots after testing and label any demo data or unfinished services.
