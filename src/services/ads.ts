import { ADS_CONFIG } from '../constants/ads';

/**
 * AdMob SDK Initialization & Helpers
 *
 * In Expo Go and web previews, ADS_CONFIG.USE_REAL_ADMOB_SDK is `false` so the app
 * uses safe simulated preview ads without requiring native Google Mobile Ads code.
 *
 * When switching to a live EAS Development Build / Production Build:
 * 1. Follow ADMOB_SETUP.md
 * 2. Uncomment the real `react-native-google-mobile-ads` calls below.
 */
let initialized = false;

export async function initializeMobileAds(): Promise<{ mode: 'mock' | 'admob' }> {
  if (initialized) {
    return { mode: ADS_CONFIG.USE_REAL_ADMOB_SDK ? 'admob' : 'mock' };
  }

  if (!ADS_CONFIG.USE_REAL_ADMOB_SDK) {
    initialized = true;
    return { mode: 'mock' };
  }

  /*
  // Uncomment after installing `react-native-google-mobile-ads` and rebuilding dev client:
  const mobileAds = (await import('react-native-google-mobile-ads')).default;
  const { AdsConsent } = await import('react-native-google-mobile-ads');

  const consentInfo = await AdsConsent.requestInfoUpdate();
  if (consentInfo.isConsentFormAvailable) {
    await AdsConsent.loadAndShowConsentFormIfRequired();
  }
  await mobileAds().initialize();
  */

  initialized = true;
  return { mode: 'admob' };
}

export function getActiveBannerUnitId(): string {
  return __DEV__ ? ADS_CONFIG.TEST_BANNER_ID : ADS_CONFIG.PRODUCTION_BANNER_ID;
}

export function getActiveRewardedUnitId(): string {
  return __DEV__ ? ADS_CONFIG.TEST_REWARDED_ID : ADS_CONFIG.PRODUCTION_REWARDED_ID;
}
