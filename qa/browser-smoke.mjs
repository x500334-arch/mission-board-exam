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
      assert((await page.locator('#auth-title').innerText()).trim() === 'Login', 'login heading missing');
      assert(await page.locator('#auth input[name=username]').count() === 1, 'username input missing');
      assert(await page.locator('#auth input[name=password]').count() === 1, 'password missing');
      assert(await page.locator('#register').isVisible(), 'login/register buttons missing');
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
await check('login accepts typed credentials and signup hides length hint', async () => {
  const { page, context } = await open({ width: 390, height: 844 }, 'registration-before');
  try {
    const username = page.locator('#auth input[name=username]');
    const password = page.locator('#auth input[name=password]');
    await username.fill('qa_user');
    await password.fill('abc');
    assert(await username.inputValue() === 'qa_user', 'username cannot be typed');
    assert(await password.inputValue() === 'abc', 'password cannot be typed');
    assert(await password.getAttribute('minlength') === null, 'login still imposes a password length');
    await page.locator('#register').click();
    assert(await page.locator('#signup').isVisible(), 'signup did not open');
    assert(!(await page.locator('#signup').innerText()).includes('Minimum 12 characters'), 'signup still shows old hint');
    assert(await page.locator('#signup input[name=password]').getAttribute('placeholder') === null, 'signup password still has a placeholder');
    const signupPassword=page.locator('#signup input[name=password]');
    const confirmPassword=page.locator('#signup input[name=confirm_password]');
    assert(await signupPassword.getAttribute('minlength') === '6', 'signup should not require 12 characters');
    assert(await page.locator('script[src*="app.js?v=20261204-pending-recovery"]').count() === 1, 'fresh signup script version missing');
    assert(await confirmPassword.getAttribute('minlength') === '6', 'password confirmation should not require 12 characters');
    await signupPassword.fill('ninechars');
    await confirmPassword.fill('ninechars');
    assert(await signupPassword.evaluate(input=>input.validity.tooShort===false), '9-character password is blocked by browser');
    const apiCheck=await page.evaluate(async ()=>{
      const response=await fetch(MBE.url+'/functions/v1/account-auth',{
        method:'POST',
        headers:{'Content-Type':'application/json','apikey':MBE.key},
        body:JSON.stringify({action:'register',username:'qa_pw_rule_probe',password:'ninechars',name:'X',board:'CBSE',medium:'English'})
      });
      const json=await response.json();
      return {status:response.status,message:json.error||''};
    });
    assert(apiCheck.status===400, 'invalid-name signup probe should be rejected');
    assert(!apiCheck.message.includes('12 characters'), 'server still requires 12-character passwords');
    assert(apiCheck.message.includes('name'), 'signup probe did not reach valid-name backend check');
  } finally { await context.close(); }
});
async function readonlyRole(role, email, password, expected) {
  if (!email || !password) { console.log('SKIP:', role + ' browser E2E (missing QA_' + role.toUpperCase() + '_EMAIL/PASSWORD GitHub secrets)'); return; }
  await check(role + ' authenticated navigation (read-only)', async () => {
    const { page, context } = await open({ width: 390, height: 844 }, role + '-before');
    try {
      await page.locator('#auth input[name=username]').fill(email);
      await page.locator('#auth input[name=password]').fill(password);
      await page.locator('#auth button').first().click();
      await page.locator('#nav button').first().waitFor({ timeout: 25000 });
      assert(await page.locator('#nav button').count() === expected.length, 'unexpected nav count');
      for (const section of expected) {
        const button = page.locator('#nav button').filter({ hasText: section }).first();
        assert(await button.count() > 0, 'missing nav ' + section);
        // Mobile sidebar is off-canvas and closes after each selection.
        // Open it for each click rather than scrolling a hidden button into view.
        const menu = page.locator('#menu-toggle');
        if (await menu.isVisible() && await menu.getAttribute('aria-expanded') !== 'true') {
          await menu.click();
          assert(await menu.getAttribute('aria-expanded') === 'true', 'mobile menu did not open for ' + section);
        }
        await button.click({ timeout: 10000 });
        const content = page.locator('#content');
        await content.waitFor({ state: 'visible' });
        await page.waitForTimeout(350);
        const text = await content.innerText();
        assert(text.trim().length > 0, 'empty section ' + section);
        const error = await page.locator('#msg').textContent();
        assert(!error?.trim(), 'section error ' + section + ': ' + error);
      }
      if(role==='admin'){
        const menu=page.locator('#menu-toggle');
        if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')!=='true')await menu.click();
        await page.locator('#nav button[data-section="Students"]').click();
        const trigger=page.locator('#orphan-refresh');
        assert(await trigger.isVisible(),'Missing orphan account recovery control');
        await trigger.click();
        await page.waitForFunction(()=>!document.querySelector('#orphan-refresh')?.disabled,{timeout:12000});
        const error=await page.locator('#msg').innerText();
        assert(!error.trim(),'orphan admin lookup error: '+error);
        const count=await page.locator('form[data-orphan-id]').count();
        assert(count>=2,'Expected orphan auth accounts to be visible to authorized admin');
        console.log('PASS: real admin can list '+count+' Auth accounts missing profiles without modifying data');
      }
      // Do not persist authenticated dashboard screenshots: they may contain private student data.
    } finally { await context.close(); }
  });
}
await readonlyRole('admin', process.env.QA_ADMIN_EMAIL, process.env.QA_ADMIN_PASSWORD, [
  'Overview','Students','Subjects','Add Resource','Lectures','Notes','Question Bank','Board Papers','Study Plan','Announcements','Homework','Classes','Exams','Results','Doubts'
]);
await readonlyRole('student', process.env.QA_STUDENT_EMAIL, process.env.QA_STUDENT_PASSWORD, [
  'Overview','Lectures','Notes','Question Bank','Board Papers','Study Plan','Announcements','Homework','Classes','Progress','Exams','Results','Doubts'
]);
await browser.close();
console.log('BROWSER_QA_SUMMARY', JSON.stringify({ passed: errors.length === 0, failures: errors, snapshots }));
if (errors.length) process.exitCode = 1;
