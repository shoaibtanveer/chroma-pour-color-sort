# Chroma Pour: Color Sort

A relaxing, cross-platform **Color Sort Puzzle** mobile game built with **React Native + Expo (TypeScript)** for **Android** and **iOS** — ready for Google AdMob banner and rewarded video ads.

## Features
- **Guaranteed-solvable levels:** Deterministic puzzle generator using mathematically reversible pours (2 colors up to 10 colors).
- **Smooth glass-tube UI:** Gradient liquid layers with meniscus highlights, spring selection lift, invalid-move shake, completion sparkles, and confetti bursts.
- **Smart Hint Solver:** Symmetry-pruned solver highlights the best next move (`FROM` → `HERE`).
- **Retention & Economy:** Daily streak tracker, 1–3 star par scoring, coins, Undo, Hint, +1 Extra Tube, and scrollable level map.
- **4 Themes:** *Midnight Lab*, *Sunrise Glass* (light mode), *Ocean Calm*, and *Arcade Plum*.
- **Accessibility:** Optional **Colorblind Symbols** mode, Sound Effects toggle, and Haptic Feedback toggle.
- **Monetization Ready:** Works immediately in **Expo Go** with safe preview Banner & Rewarded ads, plus a demo **Remove Ads** upgrade and step-by-step live setup in [`ADMOB_SETUP.md`](./ADMOB_SETUP.md).

## Run on Your Phone (No Computer Needed)
1. Install **Expo Go** from the App Store or Google Play (make sure it's updated to the latest version).
2. On your phone browser, open [snack.expo.dev](https://snack.expo.dev/), sign in, and import this GitHub repository (`shoaibtanveer/chroma-pour-color-sort`).
3. Tap **Open in Expo Go** to play live on your phone.

## Run Locally (With a Computer)
```bash
npm install
npx expo start
```
Scan the QR code with **Expo Go**.

## Build for Google Play & App Store (No Xcode Needed)
This project includes [`eas.json`](./eas.json) for cloud builds via [expo.dev](https://expo.dev/). Connect this GitHub repository to EAS Build to compile Android (`.aab`/`.apk`) and iOS (`.ipa`) builds in the cloud.

## Going Live with Real Google AdMob Ads
See [`ADMOB_SETUP.md`](./ADMOB_SETUP.md) for the exact steps to swap the preview ad slots for live Google AdMob banners and rewarded video ads.

## Tests & Typecheck
```bash
npx tsc --noEmit
npx tsx --test tests/puzzleEngine.test.ts
```
