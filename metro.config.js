const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
// Folders Metro must not crawl/watch (huge Gradle caches and native build output
// caused "Failed to start watch mode").
const blockDirs = [
  '.gradle-user',
  '.temp',
  '.git',
  '.idea',
  'android',
  'ios',
  'admin-web',
  'functions',
  'docs',
  'design-import',
];
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sep = '[\\\\/]';
const root = __dirname.split(/[\\/]/).map(escape).join(sep);
const blockList = [
  ...blockDirs.map(d => new RegExp(`^${root}${sep}${escape(d)}${sep}.*$`)),
  /.*[\\/]android[\\/](build|\.gradle|\.cxx|\.kotlin)[\\/].*/,
  /.*[\\/]node_modules[\\/].*[\\/]android[\\/](build|\.gradle|\.cxx)[\\/].*/,
];

// Limit parallel transforms so Metro can run beside Android Studio and its emulator.
const config = {
  maxWorkers: 2,
  resolver: { blockList },
  watcher: { healthCheck: { enabled: false } },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
