import { runCrawlAnalyzeWorkflow } from '../workflows/crawlAnalyzeWorkflow.js';

const url = process.argv[2];

if (!url) {
  throw new Error('Usage: npm run demo:crawl -- https://example.com');
}

const result = await runCrawlAnalyzeWorkflow({
  extractionGoal: 'Extract core page facts, forms, contact information, prices, policies, and obvious next actions.',
  modelRole: 'pageAnalyze',
  url,
});

console.log(JSON.stringify(result, null, 2));

