// Page object for the chatbot UI. Every selector lives here, so pointing the
// suite at a different chatbot only means updating this one file.
const { expect } = require('@playwright/test');

class ChatPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.input = page.getByTestId('chat-input');
    this.sendButton = page.getByTestId('send-button');
    this.botMessages = page.getByTestId('bot-message');
    this.userMessages = page.getByTestId('user-message');
    this.typingIndicator = page.getByTestId('typing-indicator');
  }

  async open() {
    await this.page.goto('/');
    await expect(this.input).toBeVisible();
    // The greeting is always the first bot message.
    await expect(this.botMessages).toHaveCount(1);
  }

  /**
   * Sends a question and waits for the bot's next reply.
   * Waits on the message count (not a fixed sleep), so slow responses don't cause flaky tests.
   * @returns {Promise<string>} the reply text
   */
  async ask(question, { timeout = 15_000 } = {}) {
    const before = await this.botMessages.count();
    await this.input.fill(question);
    await this.sendButton.click();
    await expect(this.botMessages).toHaveCount(before + 1, { timeout });
    await expect(this.typingIndicator).toHaveCount(0);
    return (await this.botMessages.nth(before).innerText()).trim();
  }
}

module.exports = { ChatPage };
