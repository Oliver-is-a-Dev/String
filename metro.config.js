const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
// Limit parallel transforms so Metro can run beside Android Studio and its emulator.
const config = { maxWorkers: 2 };

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
