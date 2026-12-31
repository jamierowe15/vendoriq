// SPDX-License-Identifier: MIT
// Opens the live VendorIQ site in a hidden browser, clicks through the demo,
// and records it as a video. The workflow then turns the video into docs/demo.gif.
import { chromium } from 'playwright';

const SITE = process.env.SITE_URL;
const API = process.env.API_URL;
const pause = ms => new Promise(r => setTimeout(r, ms));

// The free App Service and the serverless database go to sleep when idle.
// Wake them up first so the recording doesn't show a long loading screen.
async function warmUp() {
  for (let i = 1; i <= 30; i++) {
    try {
      const r = await fetch(`${API}/api/vendors`, { headers: { 'X-Demo-Mode': '1' } });
      if (r.ok) { console.log(`API is awake (try ${i})`); return; }
      console.log(`Try ${i}: API answered ${r.status}, waiting...`);
    } catch (e) { console.log(`Try ${i}: ${e.message}, waiting...`); }
    await pause(10_000);
  }
  throw new Error('The API did not wake up within 5 minutes.');
}

// The AI service sleeps too: one copilot call wakes it so the recording shows a quick answer.
async function warmUpAi() {
  for (let i = 1; i <= 12; i++) {
    try {
      const r = await fetch(`${API}/api/ai/copilot`, {
        method: 'POST',
        headers: { 'X-Demo-Mode': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'How often are high-risk vendors reassessed?' })
      });
      if (r.ok) { console.log(`AI service is awake (try ${i})`); return; }
      console.log(`AI try ${i}: ${r.status}, waiting...`);
    } catch (e) { console.log(`AI try ${i}: ${e.message}, waiting...`); }
    await pause(10_000);
  }
  console.log('AI service did not answer; recording anyway.');
}

await warmUp();
await warmUpAi();

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: 'video', size: { width: 1280, height: 720 } },
});
const page = await context.newPage();

await page.goto(SITE, { waitUntil: 'networkidle' });
// Hold on the front page so viewers see the "Try the demo" button
await page.getByRole('button', { name: /Try the demo/ }).waitFor();
await pause(3500);

// 1. Start the read-only demo
await page.getByRole('button', { name: /Try the demo/ }).click();
await page.getByRole('heading', { name: 'Vendors', exact: true }).waitFor();
await page.locator('table a').first().waitFor();
await pause(2500);

// 2. Open the first vendor and show its details and contracts
await page.locator('table a').first().click();
await page.getByRole('heading', { name: 'Contracts' }).waitFor();
await pause(2000);
await page.mouse.wheel(0, 400);
await pause(2000);

// 3. RFx: open the first sourcing event to show bids ranked by price and risk
await page.getByRole('link', { name: 'RFx', exact: true }).click();
await page.getByRole('heading', { name: /Sourcing events/ }).waitFor();
await pause(1500);
await page.locator('table button.link').first().click();
await page.getByRole('heading', { name: /Bids for/ }).waitFor();
await pause(3500);

// 4. Show the AI assistant page
await page.getByRole('link', { name: 'Assistant', exact: true }).click();
await page.getByRole('heading', { name: /Ask VendorIQ/ }).waitFor();
await pause(2500);

// 5. AI Suite: vendor onboarding workflow with the AI brief and every team's sign-off
await page.getByRole('link', { name: 'Onboarding', exact: true }).click();
await page.getByRole('heading', { name: 'Vendor onboarding' }).waitFor();
await pause(1500);
await page.getByRole('button', { name: 'Fabrikam Staffing' }).click();
await page.getByText('AI brief').waitFor();
await pause(1500);
await page.mouse.wheel(0, 350);
await pause(3000);

// 6. Policy copilot: an answer grounded in policy documents, with its source
await page.getByRole('link', { name: 'Policy copilot', exact: true }).click();
await page.getByRole('heading', { name: 'Policy copilot' }).waitFor();
await pause(1200);
await page.getByRole('button', { name: /background check/ }).click();
await page.getByText('Sources:').waitFor({ timeout: 120_000 });
await pause(3500);

// 7. Angular Legal portal: AI contract clause review with risk ratings
await page.getByRole('link', { name: 'Legal review', exact: true }).click();
await page.getByRole('button', { name: 'Review contract' }).waitFor();
await pause(1500);
await page.getByRole('button', { name: 'Review contract' }).click();
await page.locator('table').waitFor({ timeout: 120_000 });
await pause(1000);
await page.mouse.wheel(0, 300);
await pause(3500);

await context.close();   // finishes writing the video file
await browser.close();
console.log('Recording saved.');