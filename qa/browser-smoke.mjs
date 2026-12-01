import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const url = process.env.QA_SITE_URL || 'https://x500334-arch.github.io/mission-board-exam/';
const errors = [];
const snapshots = [];
const browser = await chromium.launch({ headless: true });
await mkdir('qa-artifacts', { recursive: true });

async function check(label, action) {
  try {
    await action();
    console.log('PASS:', label);
  } catch (error) {
    errors.push(label + ': ' + error.message);
    console.error('FAIL:', label, error.message);
  }
}
function assert(value, message) { if (!value) throw new Error(message); }
async function open(viewport, name) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  assert(response?.ok(), 'GitHub Pages HTTP ' + response?.status());
  await page.waitForSelector('#auth', { timeout: 20000 });
  await page.screenshot({ path: 'qa-artifacts/' + name + '.png', fullPage: true });
  snapshots.push({ name, viewport, http: response.status() });
  return { context, page };
}
for (const [name, width, height] of [['mobile360',360,780],['mobile390',390,844],['tablet768',768,1024],['desktop1365',1365,900]]) {
  await check(name + ' public login and responsive layout', async () => {
    const { context, page } = await open({ width, height }, name);
    try {
      assert(await page.locator('h1').first().innerText() === 'Mission Board Exam', 'login heading missing');
      assert(await page.locator('#auth input[name=email]').count() === 1, 'email input missing');
      assert(await page.locator('#auth input[name=password]').count() === 1, 'password missing');
      assert(await page.locator('#auth button').count() >= 2, 'login/register buttons missing');
      const dimensions = await page.evaluate(() => ({ visible: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      assert(dimensions.scroll <= dimensions.visible + 2, 'horizontal overflow ' + JSON.stringify(dimensions));
      assert(await page.locator('#auth button').first().isEnabled(), 'Login button disabled');
    } finally { await context.close(); }
  });
}
await check('dark mode and persistence', async () => {
  const { page, context } = await open({ width: 390, height: 844 }, 'theme-before');
  try {
    await page.locator('#theme').click();
    assert(await page.locator('html.dark').count() === 1, 'theme switch failed');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert(await page.locator('html.dark').count() === 1, 'theme did not persist');
    await page.screenshot({ path: 'qa-artifacts/mobile-dark.png', fullPage: true });
  } finally { await context.close(); }
});
await check('new registration requires 12+ characters without submitting registration', async () => {
  const { page, context } = await open({ width: 390, height: 844 }, 'registration-before');
  try {
    await page.locator('#auth input[name=email]').fill('qa-no-signup@example.invalid');
    await page.locator('#auth input[name=password]').fill('12345678901');
    await page.locator('#register').click();
    await page.waitForFunction(() => document.querySelector('#msg')?.textContent.includes('12 characters'), { timeout: 3000 });
  } finally { await context.close(); }
});
async function readonlyRole(role, email, password, expected) {
  if (!email || !password) { console.log('SKIP:', role + ' browser E2E (missing QA_' + role.toUpperCase() + '_EMAIL/PASSWORD GitHub secrets)'); return; }
  await check(role + ' authenticated navigation (read-only)', async () => {
    const { page, context } = await open({ width: 390, height: 844 }, role + '-before');
    try {
      await page.locator('#auth input[name=email]').fill(email);
      await page.locator('#auth input[name=password]').fill(password);
      await page.locator('#auth button').first().click();
      await page.locator('#nav button').first().waitFor({ timeout: 25000 });
      assert(await page.locator('#nav button').count() === expected.length, 'unexpected nav count');
      for (const section of expected) {
        const button = page.locator('#nav button').filter({ hasText: new RegExp('^' + section.replace(/[.*+?^\u0024{}()|[\]\\]/g,'\\\u0024&')) }).first();
        assert(await button.count() > 0, 'missing nav ' + section);
        await button.click();
        const content = page.locator('#content');
        await content.waitFor({ state: 'visible' });
        await page.waitForTimeout(350);
        const text = await content.innerText();
        assert(text.trim().length > 0, 'empty section ' + section);
        const error = await page.locator('#msg').textContent();
        assert(!error?.trim(), 'section error ' + section + ': ' + error);
      }
      await page.screenshot({ path: 'qa-artifacts/' + role + '-nav.png', fullPage: true });
    } finally { await context.close(); }
  });
}
await readonlyRole('admin', process.env.QA_ADMIN_EMAIL, process.env.QA_ADMIN_PASSWORD, [
  'Students','Subjects','Add resource','Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class','Exams','Results','Doubts'
]);
await readonlyRole('student', process.env.QA_STUDENT_EMAIL, process.env.QA_STUDENT_PASSWORD, [
  'Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class','Progress','Exams','Results','Doubts'
]);
await browser.close();
console.log('BROWSER_QA_SUMMARY', JSON.stringify({ passed: errors.length === 0, failures: errors, snapshots }));
if (errors.length) process.exitCode = 1;
