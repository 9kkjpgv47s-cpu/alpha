const { chromium, firefox, webkit } = require('playwright');

async function comprehensiveTest() {
  console.log('🔬 MAX EFFORT COMPREHENSIVE DIAGNOSTIC TEST');
  console.log('==========================================\n');

  const browsers = [
    { name: 'Chromium', launcher: chromium },
    { name: 'Firefox', launcher: firefox },
    { name: 'WebKit', launcher: webkit }
  ];

  for (const browserType of browsers) {
    console.log(`🌐 Testing with ${browserType.name}...`);

    let browser;
    try {
      browser = await browserType.launcher.launch({
        headless: false,
        args: ['--no-sandbox', '--disable-web-security', '--disable-features=VizDisplayCompositor']
      });

      const page = await browser.newPage();

      // Comprehensive error tracking
      const errors = { console: [], page: [], network: [] };

      page.on('console', msg => {
        if (msg.type() === 'error') {
          errors.console.push(msg.text());
        }
      });

      page.on('pageerror', error => {
        errors.page.push(error.message);
      });

      page.on('requestfailed', request => {
        errors.network.push(`${request.url()} - ${request.failure()?.errorText}`);
      });

      // Test basic connectivity
      console.log(`  📡 Testing localhost:3000 connectivity...`);
      const response = await page.goto('http://localhost:3000', {
        waitUntil: 'domcontentloaded',
        timeout: 10000
      });

      if (!response) {
        console.log(`  ❌ ${browserType.name}: No response from server`);
        continue;
      }

      console.log(`  ✅ ${browserType.name}: Server responded (${response.status()})`);

      // Wait for potential hydration
      await page.waitForTimeout(3000);

      // Check for critical elements
      const checks = [
        { name: 'Page Title', selector: 'title', type: 'title' },
        { name: 'App Container', selector: '[class*="app"], [class*="App"]', type: 'count' },
        { name: 'Sidebar', selector: '[class*="sidebar"], [class*="Sidebar"]', type: 'count' },
        { name: 'New Chat Button', selector: 'text=/New Conversation|New Chat/i', type: 'count' },
        { name: 'Welcome Text', selector: 'text=/Welcome to Alpha|Start a conversation/i', type: 'count' },
        { name: 'Error Messages', selector: 'text=/error|Error|failed|Failed/i', type: 'count' },
        { name: 'Loading Indicators', selector: '[class*="loading"], [class*="spinner"]', type: 'count' }
      ];

      console.log(`  🔍 Checking UI elements...`);
      for (const check of checks) {
        try {
          let result;
          if (check.type === 'title') {
            result = await page.title();
            console.log(`    ${result ? '✅' : '❌'} ${check.name}: "${result}"`);
          } else if (check.type === 'count') {
            result = await page.locator(check.selector).count();
            console.log(`    ${result > 0 ? '✅' : '❌'} ${check.name}: ${result} found`);
          }
        } catch (e) {
          console.log(`    ❌ ${check.name}: Error - ${e.message}`);
        }
      }

      // Test New Conversation flow
      console.log(`  🖱️  Testing New Conversation flow...`);
      const newChatButton = page.locator('text=/New Conversation|New Chat/i');
      const buttonCount = await newChatButton.count();

      if (buttonCount > 0) {
        console.log(`    ✅ Found ${buttonCount} New Conversation button(s)`);

        // Click the first one
        await newChatButton.first().click();
        await page.waitForTimeout(2000);

        // Check if chat input appears
        const chatInput = page.locator('textarea, input[type="text"][placeholder*="message"]');
        const inputCount = await chatInput.count();
        console.log(`    ${inputCount > 0 ? '✅' : '❌'} Chat input appeared: ${inputCount} found`);

        // Test API call if input is available
        if (inputCount > 0) {
          console.log(`    ⌨️  Testing message sending...`);
          await chatInput.first().fill('Test message from diagnostic');
          await page.waitForTimeout(500);

          // Look for send button
          const sendButton = page.locator('button[type="submit"], button:has-text("Send"), [class*="send"]');
          const sendCount = await sendButton.count();

          if (sendCount > 0) {
            console.log(`    ✅ Send button found: ${sendCount}`);
            await sendButton.first().click();

            // Wait for response
            await page.waitForTimeout(5000);

            // Check for new messages
            const messages = page.locator('[class*="message"], [class*="Message"]');
            const messageCount = await messages.count();
            console.log(`    📨 Messages after send: ${messageCount}`);
          } else {
            console.log(`    ❌ No send button found`);
          }
        }
      } else {
        console.log(`    ❌ No New Conversation button found`);
      }

      // Check for JavaScript functionality
      console.log(`  💻 Testing JavaScript functionality...`);
      const jsTests = [
        { name: 'React Loaded', code: 'typeof React !== "undefined"' },
        { name: 'Next.js Loaded', code: 'typeof __NEXT_DATA__ !== "undefined"' },
        { name: 'Local Storage', code: 'typeof localStorage !== "undefined"' },
        { name: 'IndexedDB', code: 'typeof indexedDB !== "undefined"' }
      ];

      for (const test of jsTests) {
        try {
          const result = await page.evaluate(test.code);
          console.log(`    ${result ? '✅' : '❌'} ${test.name}: ${result}`);
        } catch (e) {
          console.log(`    ❌ ${test.name}: Error - ${e.message}`);
        }
      }

      // Network test
      console.log(`  🌐 Testing network requests...`);
      const [apiResponse] = await Promise.all([
        page.waitForResponse(resp => resp.url().includes('/api/'), { timeout: 5000 }).catch(() => null),
        page.reload({ waitUntil: 'networkidle' })
      ]);

      if (apiResponse) {
        console.log(`    ✅ API call detected: ${apiResponse.url()} (${apiResponse.status()})`);
      } else {
        console.log(`    ⚠️  No API calls detected during page load`);
      }

      // Error summary
      console.log(`  🚨 Error Summary for ${browserType.name}:`);
      console.log(`    Console errors: ${errors.console.length}`);
      console.log(`    Page errors: ${errors.page.length}`);
      console.log(`    Network errors: ${errors.network.length}`);

      if (errors.console.length > 0) {
        console.log(`    📋 Console errors:`);
        errors.console.slice(0, 3).forEach((error, i) => console.log(`      ${i+1}. ${error}`));
      }

      // Take diagnostic screenshot
      await page.screenshot({
        path: `diagnostic-${browserType.name.toLowerCase()}.png`,
        fullPage: true
      });
      console.log(`    📸 Screenshot saved: diagnostic-${browserType.name.toLowerCase()}.png`);

    } catch (error) {
      console.log(`  💥 ${browserType.name} test failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }

    console.log(`  ✅ ${browserType.name} test completed\n`);
  }

  // Final recommendations
  console.log('🎯 DIAGNOSTIC COMPLETE - RECOMMENDATIONS:');
  console.log('==========================================');
  console.log('1. 🔍 Check browser console for JavaScript errors');
  console.log('2. 🌐 Ensure localhost:3000 is accessible (no firewall blocking)');
  console.log('3. 🧹 Clear browser cache and try incognito mode');
  console.log('4. 📱 Try different browsers (Chrome, Firefox, Safari)');
  console.log('5. 🔄 Restart the dev server: npm run dev');
  console.log('6. ⚙️  Check if JavaScript is enabled in browser');
  console.log('7. 🔑 Verify xAI API key is properly configured');
  console.log('8. 📊 Check screenshots for visual issues');

  console.log('\n🏁 MAX EFFORT DIAGNOSTIC COMPLETED');
}

comprehensiveTest().catch(console.error);