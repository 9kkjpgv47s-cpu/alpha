const { chromium } = require('playwright');

async function testApp() {
  console.log('Launching browser...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000');

  console.log('Waiting for page to load...');
  await page.waitForLoadState('networkidle');

  console.log('Page title:', await page.title());
  console.log('Page URL:', page.url());

  // Take a screenshot
  await page.screenshot({ path: 'app-screenshot.png' });
  console.log('Screenshot saved as app-screenshot.png');

  // Check if there's any error text
  const errorText = await page.locator('text=/error|Error|failed|Failed/i').first().textContent();
  if (errorText) {
    console.log('Found error text:', errorText);
  }

  // Check the console for errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });

  // Wait a bit and check for console errors
  await page.waitForTimeout(2000);

  if (errors.length > 0) {
    console.log('Console errors found:');
    errors.forEach(error => console.log('  -', error));
  } else {
    console.log('No console errors found');
  }

  // Try to find the "New Conversation" button
  const newChatButton = page.locator('text=New Conversation');
  const buttonExists = await newChatButton.count() > 0;
  console.log('New Conversation button found:', buttonExists);

  if (buttonExists) {
    console.log('Clicking New Conversation button...');
    await newChatButton.click();
    await page.waitForTimeout(1000);

    // Check if chat input appears
    const chatInput = page.locator('textarea[placeholder*="message"]');
    const inputExists = await chatInput.count() > 0;
    console.log('Chat input found after creating chat:', inputExists);

    if (inputExists) {
      console.log('Typing a test message...');
      await chatInput.fill('Hello, this is a test message');
      await page.waitForTimeout(1000);

      // Try to find and click send button
      const sendButton = page.locator('button[type="submit"]');
      if (await sendButton.count() > 0) {
        console.log('Clicking send button...');
        await sendButton.click();

        // Wait for response or error
        await page.waitForTimeout(3000);

        // Check for any new errors
        const newErrors = [];
        page.on('console', msg => {
          if (msg.type() === 'error') {
            newErrors.push(msg.text());
          }
        });

        if (newErrors.length > 0) {
          console.log('New console errors after sending message:');
          newErrors.forEach(error => console.log('  -', error));
        }
      }
    }
  }

  console.log('Test completed. Closing browser...');
  await browser.close();
}

testApp().catch(console.error);