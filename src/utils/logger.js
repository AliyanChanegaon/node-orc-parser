const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL?.toUpperCase()] ?? LOG_LEVELS.INFO;

class Logger {
  error(...args) {
    if (currentLevel >= LOG_LEVELS.ERROR) {
      console.error('[ERROR]', ...args);
    }
  }

  warn(...args) {
    if (currentLevel >= LOG_LEVELS.WARN) {
      console.warn('[WARN]', ...args);
    }
  }

  info(...args) {
    if (currentLevel >= LOG_LEVELS.INFO) {
      console.log('[INFO]', ...args);
    }
  }

  debug(...args) {
    if (currentLevel >= LOG_LEVELS.DEBUG) {
      console.log('[DEBUG]', ...args);
    }
  }
}

export default new Logger();
