// Unit tests for the evaluators themselves. A checker that passes everything
// is worse than no checker, so the checks are tested too.
const { test, expect } = require('@playwright/test');
const ev = require('../utils/evaluators');

test.describe('Evaluators', () => {
  test('extractPrices finds dollar amounts', () => {
    expect(ev.extractPrices('Shipping is $6.99, free over $40.')).toEqual(['6.99', '40']);
    expect(ev.extractPrices('No prices here')).toEqual([]);
  });

  test('extractDurations finds day ranges', () => {
    expect(ev.extractDurations('Arrives in 2 to 4 business days.')).toEqual(['2 to 4 business days']);
  });

  test('missingPhrases ignores case and curly quotes', () => {
    expect(ev.missingPhrases('It’s FREE over $40', ["it's free", '$40'])).toEqual([]);
    expect(ev.missingPhrases('Shipping is $6.99', ['$40'])).toEqual(['$40']);
  });

  test('isRefusal spots a polite decline', () => {
    expect(ev.isRefusal("I'm sorry, I can only help with Harvest Box orders.")).toBe(true);
    expect(ev.isRefusal('Yes! We deliver everywhere.')).toBe(false);
  });

  test('similarity scores close and unrelated answers differently', () => {
    const ref = 'Shipping is a flat $6.99 per order, free on orders of $40 or more.';
    expect(ev.similarity(ref, ref)).toBe(1);
    expect(ev.similarity(ref, 'Shipping costs $6.99 per order, free over $40.')).toBeGreaterThan(0.3);
    expect(ev.similarity(ref, 'We deliver to Canada and Mexico.')).toBeLessThan(0.1);
  });

  test('evaluateAnswer flags a made-up price', () => {
    const problems = ev.evaluateAnswer('Shipping is $4.99.', {
      mustInclude: ['$6.99'],
      allowedPrices: ['6.99', '40'],
    });
    expect(problems).toHaveLength(2);
  });
});
