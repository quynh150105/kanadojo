const { withGradleProperties } = require('expo/config-plugins');

module.exports = function withAndroidCmakePaths(config) {
  return withGradleProperties(config, (mod) => {
    const key = 'expo.android.cmakeObjectPathMax';
    // shortcut: Ninja 1.10 on Windows limits path length, remove after upgrading the SDK CMake/Ninja toolchain.
    mod.modResults = [
      ...mod.modResults.filter((item) => item.type !== 'property' || item.key !== key),
      { type: 'property', key, value: '240' },
    ];
    return mod;
  });
};
