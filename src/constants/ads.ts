import { Platform } from 'react-native';

/**
 * Google AdMob Configuration
 *
 * By default this project runs with SAFE TEST/PREVIEW ADS so it works
 * immediately in Expo Go and web preview without native build errors.
 *
 * When you're ready to go live with real ads (using EAS Build — no Xcode needed):
 * 1. Follow ADMOB_SETUP.md to install `react-native-google-mobile-ads` and
 *    build an Expo Development Client.
 * 2. Replace the PRODUCTION_* IDs below with your real AdMob Ad Unit IDs.
 * 3. Set USE_REAL_ADMOB_SDK = true.
 */
export const ADS_CONFIG = {
  USE_REAL_ADMOB_SDK: false,

  // Official Google sample App IDs (safe for development only)
  TEST_ANDROID_APP_ID: 'ca-app-pub-3940256099942544~3347511713',
  TEST_IOS_APP_ID: 'ca-app-pub-3940256099942544~1458002511',

  // Official Google sample Ad Unit IDs
  TEST_BANNER_ID: Platform.select({
    ios: 'ca-app-pub-3940256099942544/2435281174',
    android: 'ca-app-pub-3940256099942544/9214589741',
    default: 'ca-app-pub-3940256099942544/9214589741',
  }),
  TEST_REWARDED_ID: Platform.select({
    ios: 'ca-app-pub-3940256099942544/1712485313',
    android: 'ca-app-pub-3940256099942544/5224354917',
    default: 'ca-app-pub-3940256099942544/5224354917',
  }),

  // Replace with your live AdMob Unit IDs before publishing
  PRODUCTION_BANNER_ID: Platform.select({
    ios: 'ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY',
    android: 'ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ',
    default: 'ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ',
  }),
  PRODUCTION_REWARDED_ID: Platform.select({
    ios: 'ca-app-pub-XXXXXXXXXXXXXXXX/AAAAAAAAAA',
    android: 'ca-app-pub-XXXXXXXXXXXXXXXX/BBBBBBBBBB',
    default: 'ca-app-pub-XXXXXXXXXXXXXXXX/BBBBBBBBBB',
  }),
};

export const ECONOMY = {
  LEVEL_WIN_BASE_COINS: 25,
  THREE_STAR_BONUS: 15,
  DAILY_STREAK_BONUS: 30,
  DAILY_CHALLENGE_COINS: 100,
  REWARDED_AD_COINS: 60,
  HINT_COST: 40,
  UNDO_PACK_COST: 30,
  EXTRA_TUBE_COST: 75,
  FREE_UNDOS_PER_LEVEL: 1,
  FREE_HINTS_PER_LEVEL: 1,
  MAX_EXTRA_TUBES: 2,
  REMOVE_ADS_PRICE_LABEL: '£2.99',
};
