const { chromium } = require('playwright');

async function simpleTest() {
  console.log('🚀 Starting simple test...');

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Listen for console errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
      console.log('❌ Console Error:', msg.text());
    }
  });

  // Listen for page errors
  page.on('pageerror', error => {
    console.log('💥 Page Error:', error.message);
  });

  try {
    console.log('📄 Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

    console.log('✅ Page loaded successfully');
    console.log('📋 Page title:', await page.title());
    console.log('🔗 Page URL:', page.url());

    // Wait a bit for any dynamic content
    await page.waitForTimeout(2000);

    // Check for basic elements
    const sidebarExists = await page.locator('[class*="sidebar"], [class*="Sidebar"]').count() > 0;
    console.log('📱 Sidebar found:', sidebarExists);

    const newChatButton = page.locator('text=/New Conversation|New Chat/i');
    const newChatExists = await newChatButton.count() > 0;
    console.log('💬 New Conversation button found:', newChatExists);

    const welcomeText = page.locator('text=/Welcome to Alpha|Start a conversation/i');
    const welcomeExists = await welcomeText.count() > 0;
    console.log('👋 Welcome message found:', welcomeExists);

    // Check if chat input is visible (it shouldn't be on welcome screen)
    const chatInput = page.locator('textarea, input[type="text"]');
    const inputExists = await chatInput.count() > 0;
    console.log('⌨️  Chat input found:', inputExists);

    // Check for any error messages
    const errorElements = page.locator('text=/error|Error|failed|Failed|cannot connect|connection/i');
    const errorExists = await errorElements.count() > 0;
    console.log('⚠️  Error messages found:', errorExists);

    if (newChatExists) {
      console.log('🖱️  Clicking New Conversation button...');
      await newChatButton.first().click();
      await page.waitForTimeout(1000);

      // Check if input appears after clicking
      const inputAfterClick = await chatInput.count() > 0;
      console.log('⌨️  Chat input after new chat:', inputAfterClick);

      if (inputAfterClick) {
        console.log('✅ Chat interface is working!');
      } else {
        console.log('❌ Chat input still not visible after creating chat');
      }
    }

    // Take a screenshot
    await page.screenshot({ path: 'simple-test-screenshot.png', fullPage: true });
    console.log('📸 Screenshot saved as simple-test-screenshot.png');

    console.log('\n📊 Summary:');
    console.log('- Page loads:', '✅');
    console.log('- No console errors:', errors.length === 0 ? '✅' : '❌');
    console.log('- New chat button visible:', newChatExists ? '✅' : '❌');
    console.log('- Welcome screen shown:', welcomeExists ? '✅' : '❌');

    if (errors.length > 0) {
      console.log('\n🚨 Console Errors:');
      errors.forEach((error, i) => console.log(`${i + 1}. ${error}`));
    }

  } catch (error) {
    console.log('💥 Test failed:', error.message);
  }

  await browser.close();
  console.log('🏁 Test completed');
}

simpleTest().catch(console.error);