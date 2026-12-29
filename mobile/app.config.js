const systemTexts = require('./modules/eject-call/ios/AppTarget/strings.json');

/** Language tags of the iOS and Android builds, each with its file in src/i18n. */
const LANGUAGES = {
  en: 'en',
  ko: 'ko',
  'zh-Hans': 'zh-CN',
  'zh-Hant': 'zh-TW',
  ja: 'ja',
  es: 'es',
  hi: 'hi',
};

/** app.json holds the configuration. This adds the texts that the system shows outside the app. */
module.exports = ({ config }) => ({
  ...config,
  locales: Object.fromEntries(
    Object.entries(LANGUAGES).map(([tag, file]) => {
      const { appName, trackingReason, musicUsage } = require(`./src/i18n/${file}.json`);
      return [
        tag,
        {
          android: { app_name: appName },
          ios: {
            CFBundleDisplayName: appName,
            NSUserTrackingUsageDescription: trackingReason,
            NSAppleMusicUsageDescription: musicUsage,
            NSAlarmKitUsageDescription: systemTexts[tag].alarmUsage,
          },
        },
      ];
    }),
  ),
});
