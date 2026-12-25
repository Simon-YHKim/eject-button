const {
  AndroidConfig,
  withAndroidManifest,
  withAppBuildGradle,
  withGradleProperties,
  withMainActivity,
  withProjectBuildGradle,
} = require('expo/config-plugins');

const LAUNCHER = 'android.intent.category.LAUNCHER';
// 3.0.8 works with the Android Gradle Plugin 9.2 of Expo SDK 58.
const CRASHLYTICS = "classpath 'com.google.firebase:firebase-crashlytics-gradle:3.0.8'";
// Libraries such as WorkManager 2.7 keep a class but do not name its constructor, which the Android
// Gradle Plugin 9 then removes. The release build crashes at the start without this.
const KEEP_CONSTRUCTORS = {
  type: 'property',
  key: 'android.r8.strictFullModeForKeepRules',
  value: 'false',
};
// Opened from anything but its icon, such as our notification, the app loses its screen with the back
// button. An ad in it then crashes the whole app (WebView 145 on Android 17), with a waiting call.
const TEMPLATE_BACK = /override fun invokeDefaultOnBackPressed\(\) {[\s\S]*?\n {2}}/;
const BACK = `override fun invokeDefaultOnBackPressed() {
      if (!moveTaskToBack(false)) super.invokeDefaultOnBackPressed()
  }`;
const APP_GRADLE = "apply from: '../../plugins/android-app.gradle'";

module.exports = function withEjectAndroid(config) {
  // The launcher icons are activity aliases in the manifest of modules/eject-call, so that a
  // disguise can replace the real one. A launcher category here would add a second, fixed icon.
  config = withAndroidManifest(config, (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    for (const filter of activity['intent-filter'] ?? []) {
      filter.category = filter.category?.filter(({ $ }) => $['android:name'] !== LAUNCHER);
    }
    return mod;
  });

  config = withMainActivity(config, (mod) => {
    if (!TEMPLATE_BACK.test(mod.modResults.contents)) {
      throw new Error('MainActivity of Expo has no invokeDefaultOnBackPressed any more');
    }
    mod.modResults.contents = mod.modResults.contents.replace(TEMPLATE_BACK, BACK);
    return mod;
  });

  config = withGradleProperties(config, (mod) => {
    mod.modResults = mod.modResults.filter((item) => item.key !== KEEP_CONSTRUCTORS.key);
    mod.modResults.push(KEEP_CONSTRUCTORS);
    return mod;
  });

  config = withProjectBuildGradle(config, ({ modResults, ...mod }) => {
    if (!modResults.contents.includes(CRASHLYTICS)) {
      modResults.contents = modResults.contents.replace(
        /dependencies\s?{/,
        `dependencies {\n    ${CRASHLYTICS}`,
      );
    }
    return { ...mod, modResults };
  });

  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes(APP_GRADLE)) {
      mod.modResults.contents += `\n${APP_GRADLE}\n`;
    }
    return mod;
  });
};
