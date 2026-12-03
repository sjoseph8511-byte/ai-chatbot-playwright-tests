// Data-driven accuracy tests: each case in golden-answers.json becomes its own test.
// To add coverage, add a case to the JSON file; no code changes needed.
const { test, expect } = require('@playwright/test');
const { ChatPage } = require('../pages/ChatPage');
const { evaluateAnswer } = require('../utils/evaluators');
const cases = require('../test-data/golden-answers.json');

test.describe('Answer accuracy (golden answers)', () => {
  for (const testCase of cases) {
    test(`${testCase.id} [${testCase.category}] ${testCase.question}`, async ({ page }, testInfo) => {
      const chat = new ChatPage(page);
      await chat.open();

      const answer = await chat.ask(testCase.question);

      // Attach the question and answer to the HTML report so failures are easy to review.
      await testInfo.attach('conversation', {
        body: `Q: ${testCase.question}\nA: ${answer}`,
        contentType: 'text/plain',
      });

      const problems = evaluateAnswer(answer, testCase);
      expect(problems, `Answer was: "${answer}"`).toEqual([]);
    });
  }
});
