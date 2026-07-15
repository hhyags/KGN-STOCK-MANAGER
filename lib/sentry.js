/**
 * Mock Sentry integration wrapper.
 */
function captureException(error, context = {}) {
  console.error('[Sentry Alert Exception]:', error);
  if (context && Object.keys(context).length > 0) {
    console.error('Context metadata:', context);
  }
}

function captureMessage(message, level = 'info') {
  console.log(`[Sentry Alert Message - ${level.toUpperCase()}]:`, message);
}

module.exports = {
  captureException,
  captureMessage,
};
