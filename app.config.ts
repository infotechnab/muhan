import type { ConfigContext, ExpoConfig } from 'expo/config';

// The app's settings are in app.json. This file adds the ones that come from
// the build's environment, so that no credentials are committed:
//
// - GOOGLE_SERVICES_JSON: the path of Firebase's google-services.json, which
//   Android needs for push notifications. On EAS it is a "file" environment
//   variable (see README, "Phone apps").
export default ({ config }: ConfigContext): ExpoConfig => {
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  return {
    ...(config as ExpoConfig),
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
