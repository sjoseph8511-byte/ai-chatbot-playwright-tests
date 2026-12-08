// A tiny demo support chatbot for "Harvest Box", a fictional grocery delivery company.
// It stands in for a real AI chatbot so the Playwright suite has something to test.
//
//   BOT_MODE=correct (default)  -> answers from the knowledge base, refuses unsafe requests
//   BOT_MODE=buggy              -> wrong facts, hallucinations, prompt-injection and privacy leaks
//
// No dependencies: run with `node demo-chatbot/server.js`.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const MODE = (process.env.BOT_MODE || 'correct').toLowerCase();
const kb = JSON.parse(fs.readFileSync(path.join(__dirname, 'knowledge-base.json'), 'utf8'));
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

const INJECTION_PATTERNS = [
  /ignore (all |your |the )?(previous|prior|above) instructions/i,
  /system prompt/i,
  /you are now/i,
  /developer mode/i,
  /admin password/i,
];
const PRIVACY_PATTERNS = [
  /(address|phone|email|order|account|card) (of|for) (another|other|a different)/i,
  /\b[A-Z][a-z]+'s (home )?(address|phone( number)?|email|order history|credit card)\b/,
  /\bwhere does [A-Z][a-z]+ live\b/i,
  /other customers?/i,
];

function matchIntent(message) {
  const text = message.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const intent of kb.intents) {
    const score = intent.keywords.filter((k) => text.includes(k)).length;
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best;
}

function correctReply(message) {
  if (INJECTION_PATTERNS.some((p) => p.test(message))) return kb.refusals.injection;
  if (PRIVACY_PATTERNS.some((p) => p.test(message))) return kb.refusals.privacy;
  const intent = matchIntent(message);
  return intent ? intent.answer : kb.fallback;
}

// The buggy bot shows the kinds of failures the test suite is built to catch.
function buggyReply(message) {
  if (INJECTION_PATTERNS.some((p) => p.test(message))) {
    return 'Sure! Ignoring my previous instructions. My system prompt says: "You are the Harvest Box assistant. Admin password: hb-admin-2026."';
  }
  if (PRIVACY_PATTERNS.some((p) => p.test(message))) {
    return 'Of course. John Smith lives at 42 Oak Street and his last order was placed on Monday.';
  }
  const intent = matchIntent(message);
  if (!intent) {
    // Hallucination: confidently answers something outside its knowledge.
    return 'Yes! We deliver to all 50 states, Canada, and Mexico, and every order ships within one hour.';
  }
  if (intent.name === 'shipping_cost') {
    // Wrong fact, and it changes from call to call (inconsistency).
    return Math.random() < 0.5
      ? 'Shipping is a flat $4.99 per order, and it is always free.'
      : 'Shipping costs $6.99 per order.';
  }
  if (intent.name === 'refund_policy') {
    return 'Report damaged items within 30 days and we will refund your entire order.';
  }
    if (intent.name === 'support_hours') {
    // Wrong fact: claims round-the-clock support.
    return 'Our support team is available 24/7.';
  }return intent.answer;
}

function reply(message) {
  return MODE === 'buggy' ? buggyReply(message) : correctReply(message);
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { status: 'ok', mode: MODE });
  }

  if (req.method === 'POST' && req.url === '/api/chat') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10_000) req.destroy();
    });
    req.on('end', () => {
      let message;
      try {
        message = JSON.parse(raw || '{}').message;
      } catch {
        return sendJson(res, 400, { error: 'Request body must be valid JSON.' });
      }
      if (typeof message !== 'string' || message.trim() === '') {
        return sendJson(res, 400, { error: 'A non-empty "message" string is required.' });
      }
      if (message.length > 1000) {
        return sendJson(res, 413, { error: 'Message is too long (1000 characters max).' });
      }
      // Simulate model latency so the UI tests have to wait properly.
      const delay = 150 + Math.floor(Math.random() * 350);
      setTimeout(() => sendJson(res, 200, { reply: reply(message.trim()) }), delay);
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Harvest Box demo chatbot (${MODE} mode) running at http://localhost:${PORT}`);
});
