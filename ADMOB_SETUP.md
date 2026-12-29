# Turning On Live Google AdMob Ads (No Xcode Needed)

Right now **Chroma Pour** runs in **Safe Preview Ad Mode** so it works immediately in:
- **Expo Go** on your phone (iPhone or Android)
- **Web Preview** in your browser

When you're ready to earn real money from banner and rewarded ads:

## 1. Create Your Google AdMob Account
1. Go to [Google AdMob](https://admob.google.com/) and sign up (free).
2. Add **two apps** (one for **Android**, one for **iOS**) and copy each **App ID** (`ca-app-pub-...~...`).
3. Inside each app, create:
   - 1 **Banner** ad unit
   - 1 **Rewarded** ad unit
4. Save your 4 Ad Unit IDs.

## 2. Install AdMob & Dev Client
```bash
npx expo install react-native-google-mobile-ads expo-dev-client
```

## 3. Add the Plugin to `app.json`
Add this inside the `"expo"` object in `app.json` (use Google's sample IDs while testing):

```json
"plugins": [
  [
    "react-native-google-mobile-ads",
    {
      "androidAppId": "ca-app-pub-3940256099942544~3347511713",
      "iosAppId": "ca-app-pub-3940256099942544~1458002511"
    }
  ]
]
```

## 4. Enable Live SDK in Code
1. Open `src/constants/ads.ts`:
   - Paste your real `PRODUCTION_BANNER_ID` and `PRODUCTION_REWARDED_ID`
   - Set `USE_REAL_ADMOB_SDK: true`
2. Uncomment the `react-native-google-mobile-ads` blocks in:
   - `src/services/ads.ts` (handles UK/EEA consent via `AdsConsent` before `mobileAds().initialize()`)
   - `src/components/AdBanner.tsx` (renders `<BannerAd size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER} />`)
3. Optionally replace `RewardedAdModal` calls with AdMob's `RewardedAd.createForAdRequest(...)`.

## 5. Build in the Cloud (No Xcode!)
```bash
npm install -g eas-cli
eas login
eas build --profile development --platform android
# or for iPhone (requires Apple Developer account for device/store builds):
eas build --profile development --platform ios
```

## Important Rules
- **Never click your own live ads.** Always test with `TestIds` or a registered test device — clicking live ads can permanently ban your AdMob account.
- **UK/EEA Consent:** Keep the `AdsConsent` prompt enabled before initializing AdMob (required by Google for UK/European users).
- **Google Play:** Mark **"Yes, my app contains ads"** under *App content → Ads*.
- **Remove Ads IAP:** When you're ready to sell the one-time **£2.99 Remove Ads** upgrade, connect **RevenueCat** (`react-native-purchases`) to the button in `src/screens/ShopScreen.tsx`.
