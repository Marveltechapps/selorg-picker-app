const { profilePathFor, resolveBuildBrand } = require('./brand.config');

module.exports = {
  preset: '@react-native/jest-preset',
  // Same build-time brand selection as Metro (APP_BRAND, unset = selorg).
  moduleNameMapper: {
    '^@active-brand-profile$': profilePathFor(resolveBuildBrand()),
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*)/)',
  ],
};
