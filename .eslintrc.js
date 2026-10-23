module.exports = {
  root: true,
  ignorePatterns: ['_source/**', 'node_modules/**', 'android/**', 'ios/**'],
  extends: '@react-native',
  rules: {
    'no-void': ['warn', { allowAsStatement: true }],
  },
};
