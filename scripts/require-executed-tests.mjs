// The aggregate summary can count an empty test file as one successful test.
// Per-file summaries count the cases actually registered by node:test.
export default async function* requireExecutedTests(events) {
  let passed = 0;
  for await (const event of events) {
    if (event.type === 'test:summary' && event.data.file) {
      passed += event.data.counts.passed;
    }
  }
  if (passed === 0) {
    process.exitCode = 1;
    yield 'CI requires at least one passing unit test. Check test discovery, skips and TODOs.\n';
  }
}
