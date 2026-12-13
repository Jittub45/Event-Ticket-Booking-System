require('reflect-metadata');
const { dataSource } = require('../dist/database/data-source');
const { resetPublicDemoEvents } = require('../dist/database/reset-public-demo');

(async () => {
  if (!['--dry-run', '--apply'].includes(process.argv[2]) || process.argv.length !== 3)
    throw new Error('Use --dry-run or --apply.');
  await dataSource.initialize();
  try {
    const apply = process.argv[2] === '--apply';
    const count = await resetPublicDemoEvents(dataSource, apply);
    console.log(`${apply ? 'Removed' : 'Eligible unbooked'} PLAY- event count: ${count}`);
  } finally {
    await dataSource.destroy();
  }
})().catch(error => {
  console.error(error instanceof Error ? error.message : 'Public demo reset failed.');
  process.exitCode = 1;
});
