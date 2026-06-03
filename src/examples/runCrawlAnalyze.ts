import boxen from 'boxen';
import { runCrawlAnalyzeWorkflow } from '../workflows/crawlAnalyzeWorkflow.js';

const url = process.argv[2];

if (!url) {
  throw new Error('Usage: npm run demo:crawl -- https://example.com');
}

console.log(boxen('🌐 网页抓取与分析', { padding: 1, borderStyle: 'round', borderColor: 'green', width: 60, textAlignment: 'center' }));

const result = await runCrawlAnalyzeWorkflow({
  extractionGoal: 'Extract core page facts, forms, contact information, prices, policies, and obvious next actions.',
  modelRole: 'pageAnalyze',
  url,
});

// 页面信息卡片
const page = result.page;
console.log(boxen(
  `标题: ${page.title || 'N/A'}\n` +
  `URL:  ${page.url}\n` +
  `描述: ${(page.metaDescription || 'N/A').slice(0, 120)}`,
  { padding: 1, borderStyle: 'single', borderColor: 'cyan', title: '📄 页面信息' }
));

// 提取结果卡片
const ext = result.extraction as Record<string, unknown>;
if (ext) {
  const summary = typeof ext.summary === 'string' ? ext.summary : JSON.stringify(ext.summary, null, 2);
  console.log(boxen(
    summary,
    { padding: 1, borderStyle: 'round', borderColor: 'yellow', title: '🔍 分析摘要' }
  ));

  // 实体列表
  if (Array.isArray(ext.entities) && ext.entities.length > 0) {
    const entityLines = (ext.entities as Array<{ name?: string; type?: string; description?: string }>)
      .slice(0, 10)
      .map((e, i) => `  ${i + 1}. ${e.name || 'N/A'} (${e.type || 'N/A'})`);
    console.log(boxen(
      entityLines.join('\n'),
      { padding: 1, borderStyle: 'single', borderColor: 'magenta', title: '🏷️ 提取实体' }
    ));
  }

  // 关键事实
  if (Array.isArray(ext.facts) && ext.facts.length > 0) {
    const factLines = (ext.facts as string[]).slice(0, 8).map((f, i) => `  ${i + 1}. ${f}`);
    console.log(boxen(
      factLines.join('\n'),
      { padding: 1, borderStyle: 'single', borderColor: 'blue', title: '💡 关键事实' }
    ));
  }

  // 警告
  if (Array.isArray(ext.warnings) && ext.warnings.length > 0) {
    console.log(boxen(
      (ext.warnings as string[]).map((w) => `  ⚠️  ${w}`).join('\n'),
      { padding: 1, borderStyle: 'double', borderColor: 'red', title: '⚠️ 警告' }
    ));
  }
}

// 模型角色
console.log(boxen(`🤖 使用模型: ${result.modelRole}`, { padding: 1, borderStyle: 'classic', borderColor: 'gray' }));

