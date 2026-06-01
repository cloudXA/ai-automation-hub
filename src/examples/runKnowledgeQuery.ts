import { ingestKnowledge, queryKnowledge } from '../knowledge/knowledgeWorkflow.js';

await ingestKnowledge({
  id: 'automation-hub-overview',
  metadata: {
    source: 'local-example',
  },
  text: [
    'The automation hub uses model roles instead of hard-coded model names.',
    'cheapExtract is for batch extraction, pageAnalyze is for long webpages, workflowPlanner is for form and release decisions.',
    'High-risk actions such as publishing, payment, deletion, or production changes require human confirmation.',
  ].join(' '),
});

const question = process.argv.slice(2).join(' ') || 'Which model role should plan a form-filling workflow?';
const result = await queryKnowledge({ question });

console.log(JSON.stringify(result, null, 2));

