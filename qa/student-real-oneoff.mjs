import { chromium } from 'playwright';
import { randomBytes } from 'node:crypto';

const url=process.env.QA_SITE_URL||'https://x500334-arch.github.io/mission-board-exam/';
if(!process.env.QA_ADMIN_EMAIL||!process.env.QA_ADMIN_PASSWORD)throw Error('Dedicated QA admin secrets not set');
const username='qastudent'+randomBytes(5).toString('hex');
const password=randomBytes(24).toString('base64url')+'A1!';
const browser=await chromium.launch({headless:true});
let adminContext,studentContext,admin,student,created=false,approved=false,suspended=false;
const expected=['Dashboard','Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class','Progress','Exams','Results','Doubts'];
const assert=(x,m)=>{if(!x)throw Error(m)};
async function open(){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage();
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
 assert(response?.ok(),'site response bad');
 await page.locator('#auth').waitFor();
 return {context,page};
}
async function login(page,name,secret){
 await page.locator('#auth input[name=username]').fill(name);
 await page.locator('#auth input[name=password]').fill(secret);
 await page.locator('#auth button[type=submit]').click();
}
async function nav(page,section){
 const button=page.locator('#nav button[data-section="'+section+'"]');
 assert(await button.count()===1,'missing nav section '+section);
 const menu=page.locator('#menu-toggle');
 if(await menu.isVisible() && await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 await button.click({timeout:9000});
 await page.locator('#content').waitFor({state:'visible'});
 await page.waitForTimeout(160);
 const e=(await page.locator('#msg').innerText()).trim();
 assert(!e,'page '+section+' error: '+e.slice(0,180));
}
async function adminAccess(shouldApprove){
 await nav(admin,'Students');
 await admin.locator('#student-search').fill(username);
 const item=admin.locator('.student-row').filter({hasText:'@'+username});
 await item.waitFor({timeout:15000});
 await item.locator('button').filter({hasText:shouldApprove?'Approve':'Suspend'}).click();
 await admin.waitForTimeout(700);
 const expectedStatus=shouldApprove?'Approved':'Access pending';
 await item.locator('.status-chip').filter({hasText:expectedStatus}).waitFor({timeout:12000});
}
try{
 ({context:studentContext,page:student}=await open());
 await student.locator('#register').click();
 await student.locator('#signup input[name=name]').fill('Automated QA Student');
 await student.locator('#signup input[name=username]').fill(username);
 await student.locator('#signup input[name=password]').fill(password);
 await student.locator('#signup input[name=confirm_password]').fill(password);
 await student.locator('#signup select[name=board]').selectOption('CBSE');
 await student.locator('#signup select[name=medium]').selectOption('English');
 await student.locator('#signup button[type=submit]').click();
 await student.getByText('Registration successful!',{exact:false}).waitFor({timeout:28000});
 created=true;
 console.log('PASS REAL STUDENT: registered isolated QA student (credentials not logged)');
 await login(student,username,password);
 await student.getByText('Waiting for admin approval').waitFor({timeout:25000});
 console.log('PASS REAL STUDENT: pending user cannot access dashboard');
 await student.locator('#out').click();
 await student.locator('#auth').waitFor();

 ({context:adminContext,page:admin}=await open());
 await login(admin,process.env.QA_ADMIN_EMAIL,process.env.QA_ADMIN_PASSWORD);
 await admin.locator('#nav button[data-section=Students]').waitFor({timeout:25000});
 await adminAccess(true);
 approved=true;
 console.log('PASS REAL STUDENT: QA admin approved QA student');

 await login(student,username,password);
 await student.locator('#nav button[data-section=Dashboard]').waitFor({timeout:25000});
 assert(await student.locator('#nav button').count()===expected.length,'student menu count mismatch');
 for(const section of expected)await nav(student,section);
 console.log('PASS REAL STUDENT: authenticated mobile navigation '+expected.length+'/'+expected.length);
 await student.locator('#out').click();
 await student.locator('#auth').waitFor({timeout:15000});
 console.log('PASS REAL STUDENT: sign out returns to login');
} finally {
 try {
  if(approved && admin && !admin.isClosed()) {
   await adminAccess(false);
   suspended=true;
   console.log('PASS REAL STUDENT CLEANUP: QA student access suspended');
  }
 }catch(e){console.error('FAIL REAL STUDENT CLEANUP:',e.message)}
 if(created && !suspended)console.error('QA_CLEANUP_REQUIRED: Test account may remain pending or approved; admin must suspend it in Students.');
 await studentContext?.close();
 await adminContext?.close();
 await browser.close();
}
if(!created||!approved||!suspended)process.exitCode=1;
