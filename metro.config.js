const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const exclusionList = require('metro-config/private/defaults/exclusionList').default;

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // Archived Expo tree under `_source` must stay out of the haste map —
  // crawling it left `_resolutionCache` undefined and crashed bundling.
  resolver: {
    blockList: exclusionList([/\/_source\/.*/]),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
