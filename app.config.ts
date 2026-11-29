import type { ConfigContext, ExpoConfig } from 'expo/config';

// The app's settings are in app.json. This file adds the ones that come from
// the build's environment, so that no credentials are committed:
//
// - GOOGLE_SERVICES_JSON: the path of Firebase's google-services.json, which
//   Android needs for push notifications. On EAS it is a "file" environment
//   variable (see README, "Phone apps").
//
// It also stops an EAS build that would have no dashboard to talk to: the
// app has no built-in server address (constants/ApiConfig.ts). Development
// builds are left alone, because they load the app from `npm run dev`, which
// reads the address from .env.
function checkDashboardAddress(): void {
  if (process.env.EAS_BUILD !== 'true' || process.env.EAS_BUILD_PROFILE === 'development') {
    return;
  }
  const appUrl = (process.env.EXPO_PUBLIC_APP_URL ?? '').trim();
  if (!/^https:\/\/[^\s/?#]+[^\s]*$/i.test(appUrl)) {
    throw new Error(
      `EXPO_PUBLIC_APP_URL must be the Muhan dashboard's https:// address in the "${process.env.EAS_BUILD_PROFILE ?? ''}" EAS environment (README, "Phone apps").`,
    );
  }
}

export default ({ config }: ConfigContext): ExpoConfig => {
  checkDashboardAddress();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  return {
    ...(config as ExpoConfig),
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
