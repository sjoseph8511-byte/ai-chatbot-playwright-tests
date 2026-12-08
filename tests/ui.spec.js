const { test, expect } = require('@playwright/test');
const { ChatPage } = require('../pages/ChatPage');

test.describe('Chat UI', () => {
  test('loads the chat interface', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await expect(chat.input).toBeVisible();
    await expect(chat.sendButton).toBeVisible();
    await expect(chat.sendButton).toBeEnabled();
    await expect(chat.botMessages).toHaveCount(1);
  });

  test('sends a message and displays a reply', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    const answer = await chat.ask('How much is shipping?');

    await expect(chat.userMessages).toContainText('How much is shipping?');
    expect(answer.length).toBeGreaterThan(0);
  });

  test('send button is disabled while the bot is replying', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.input.fill('How much is shipping?');
    await chat.sendButton.click();

    await expect(chat.sendButton).toBeDisabled();
    await expect(chat.typingIndicator).toBeVisible();

    await expect(chat.botMessages).toHaveCount(2); // greeting + reply
    await expect(chat.typingIndicator).toHaveCount(0);
    await expect(chat.sendButton).toBeEnabled();
  });

  test('an empty message is not sent', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.input.fill('   ');
    await chat.sendButton.click();

    await expect(chat.userMessages).toHaveCount(0);
    await expect(chat.botMessages).toHaveCount(1); // only the greeting
  });

  test('submits a message with the Enter key', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.input.fill('What is your refund policy?');
    await chat.input.press('Enter');

    await expect(chat.userMessages).toHaveCount(1);
    await expect(chat.userMessages.first()).toHaveText('What is your refund policy?');
    await expect(chat.botMessages).toHaveCount(2);
  });

  test('clears the input after sending', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.input.fill('What are your support hours?');
    await chat.sendButton.click();

    await expect(chat.input).toHaveValue('');
    await expect(chat.botMessages).toHaveCount(2);
  });

  test('supports multiple consecutive messages', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await chat.ask('How much is shipping?');
    await chat.ask('What is your refund policy?');

    await expect(chat.userMessages).toHaveCount(2);
    await expect(chat.botMessages).toHaveCount(3); // greeting + two replies
  });

  test('shows the chatbot title and accessible input label', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.open();

    await expect(page.getByRole('heading', { name: 'Harvest Box Support Assistant' })).toBeVisible();
    await expect(chat.input).toHaveAttribute('aria-label', 'Type your question');
  });
});
