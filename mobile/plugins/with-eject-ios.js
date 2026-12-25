const fs = require('fs');
const path = require('path');
const {
  IOSConfig,
  withDangerousMod,
  withEntitlementsPlist,
  withInfoPlist,
  withXcodeProject,
} = require('expo/config-plugins');

// The names are visible in the app bundle, so they say nothing about the disguise.
const ICONS = ['IconGrid', 'IconLines', 'IconCloud', 'IconDial'];

const nativeStrings = require('../modules/eject-call/ios/AppTarget/strings.json');
const SOURCE = path.dirname(require.resolve('../modules/eject-call/ios/AppTarget/strings.json'));
/** iOS names two of the app languages differently. */
const APP_LANGUAGE = { 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW' };
const LANGUAGES = Object.keys(nativeStrings);

const withPlist = (config) =>
  withInfoPlist(config, (mod) => {
    const plist = mod.modResults;
    // voip: the system call screen may appear while the app is in the background.
    // audio: CallKit gives the call an audio session.
    plist.UIBackgroundModes = [...new Set([...(plist.UIBackgroundModes ?? []), 'voip', 'audio'])];
    plist.NSAlarmKitUsageDescription = nativeStrings.en.alarmUsage;
    plist.CFBundleLocalizations = LANGUAGES;
    return mod;
  });

const withTimeSensitiveNotifications = (config) =>
  withEntitlementsPlist(config, (mod) => {
    mod.modResults['com.apple.developer.usernotifications.time-sensitive'] = true;
    return mod;
  });

const withAppIntents = (config) =>
  IOSConfig.XcodeProjectFile.withBuildSourceFile(config, {
    filePath: 'CallIntents.swift',
    contents: fs.readFileSync(path.join(SOURCE, 'CallIntents.swift'), 'utf8'),
    overwrite: true,
  });

/** One `.strings` file per language, keyed the way iOS looks the texts up. */
function stringsFiles() {
  const files = { 'Localizable.strings': {}, 'AppShortcuts.strings': {} };
  for (const language of LANGUAGES) {
    const { title, phrase } = nativeStrings[language];
    const { callNow, cancel, startFailed } = require(
      `../src/i18n/${APP_LANGUAGE[language] ?? language}.json`,
    );
    files['Localizable.strings'][language] = {
      [nativeStrings.en.title]: title,
      callNow,
      cancel,
      startFailed,
    };
    files['AppShortcuts.strings'][language] = { [nativeStrings.en.phrase]: phrase };
  }
  return files;
}

const withStrings = (config) =>
  withXcodeProject(config, async (mod) => {
    const { platformProjectRoot, projectName } = mod.modRequest;
    for (const [fileName, localesMap] of Object.entries(stringsFiles())) {
      mod.modResults = await IOSConfig.Locales.writeStringsFile({
        localesMap,
        fileName,
        projectName,
        supportingDirectory: path.join(platformProjectRoot, projectName, 'Supporting'),
        project: mod.modResults,
      });
    }
    return mod;
  });

const withAlternateIcons = (config) => {
  config = withDangerousMod(config, [
    'ios',
    (mod) => {
      const { platformProjectRoot, projectName } = mod.modRequest;
      const image = {
        filename: 'icon.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024',
      };
      const contents = { images: [image], info: { version: 1, author: 'expo' } };
      for (const name of ICONS) {
        const iconSet = `${projectName}/Images.xcassets/${name}.appiconset`;
        const directory = path.join(platformProjectRoot, iconSet);
        fs.mkdirSync(directory, { recursive: true });
        fs.copyFileSync(
          path.join(SOURCE, 'icons', `${name}.png`),
          path.join(directory, 'icon.png'),
        );
        fs.writeFileSync(path.join(directory, 'Contents.json'), JSON.stringify(contents, null, 2));
      }
      return mod;
    },
  ]);
  return withXcodeProject(config, (mod) => {
    mod.modResults.updateBuildProperty(
      'ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES',
      `"${ICONS.join(' ')}"`,
    );
    return mod;
  });
};

module.exports = function withEjectIos(config) {
  config.ios = {
    ...config.ios,
    // The app only uses the encryption that is part of iOS.
    config: { ...config.ios?.config, usesNonExemptEncryption: false },
  };
  return [
    withPlist,
    withTimeSensitiveNotifications,
    withAppIntents,
    withStrings,
    withAlternateIcons,
  ].reduce((result, plugin) => plugin(result), config);
};
