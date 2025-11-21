require('ts-node/register');
const cache = require('./src/libs/cache').default;
(async () => {
  try {
    await cache.set('testkey', '123', 'EX', 60);
    const val = await cache.get('testkey');
    console.log('Cache set/get ok:', val);
  } catch (err) {
    console.error('Cache error', err);
  } finally {
    process.exit(0);
  }
})();
