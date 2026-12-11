// Screen tests render the real Expo Router app. Storage and contract tests are
// plain TypeScript and stay on the faster Node test runner (`npm run test:unit`).
const shared = {
  testMatch: ['<rootDir>/src/__tests__/screens/**/*.test.tsx'],
  // packages/contracts sits outside this app; resolve its imports from here, as
  // metro.config.js does.
  modulePaths: ['<rootDir>/node_modules'],
  moduleNameMapper: {
    '^@react-native-async-storage/async-storage$':
      '@react-native-async-storage/async-storage/jest/async-storage-mock',
  },
};

module.exports = {
  projects: [
    { preset: 'jest-expo/ios', ...shared },
    { preset: 'jest-expo/android', ...shared },
  ],
};
