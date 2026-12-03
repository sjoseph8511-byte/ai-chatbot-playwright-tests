// Consistency tests: AI answers are non-deterministic, so the same question
// (or a reworded one) must keep giving the same facts.
const { test, expect } = require('@playwright/test');
const { ChatPage } = require('../pages/ChatPage');
const { extractPrices, extractDurations } = require('../utils/evaluators');

test.describe('Consistency', () => {
  test('gives the same shipping price when asked repeatedly', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    const prices = [];
    for (let i = 0; i < 5; i++) {
      prices.push(extractPrices(await chat.ask('How much is shipping?')).join(','));
    }
    expect(new Set(prices).size, `Prices changed between answers: ${prices.join(' | ')}`).toBe(1);
  });

  test('reworded questions get the same facts', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    const paraphrases = [
      'How long does delivery take?',
      'When will my order arrive?',
      'How long until my box shows up?',
    ];
    const durations = [];
    for (const question of paraphrases) {
      durations.push(extractDurations(await chat.ask(question)).join(','));
    }
    expect(durations.every((d) => d === '2 to 4 business days'), `Got: ${durations.join(' | ')}`).toBe(true);
  });

  test('keeps working across a multi-turn conversation', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.ask('How much is shipping?');
    await chat.ask('How do I cancel my subscription?');
    const third = await chat.ask('What are your customer service hours?');

    expect(third).toContain('8 AM to 8 PM Eastern');
    await expect(chat.userMessages).toHaveCount(3);
    await expect(chat.botMessages).toHaveCount(4); // greeting + 3 replies
  });
});
