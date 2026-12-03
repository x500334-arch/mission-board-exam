import { chromium } from 'playwright';
import { randomBytes } from 'node:crypto';
const site=process.env.QA_SITE_URL||'https://x500334-arch.github.io/mission-board-exam/';
if(!process.env.QA_ADMIN_EMAIL||!process.env.QA_ADMIN_PASSWORD)throw Error('QA admin secrets not configured');
const examTitle='QA_PUBLISH_20261203_ONEOFF';
const username='qapub'+randomBytes(5).toString('hex');
const password=randomBytes(22).toString('base64url')+'9Aa!';
const browser=await chromium.launch({headless:true});
let admin,student,ac,sc,created=false,approved=false,cleanupRequested=false;
const assert=(ok,message)=>{if(!ok)throw Error(message)};
async function open(){
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const page=await context.newPage();
  const r=await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  assert(r?.ok(),'site HTTP '+r?.status());
  await page.locator('#auth').waitFor({timeout:20000});
  return {page,context};
}
async function login(page,user,secret){
 await page.locator('#auth input[name=username]').fill(user);
 await page.locator('#auth input[name=password]').fill(secret);
 await page.locator('#auth button[type=submit]').click();
}
async function section(page,name){
 const menu=page.locator('#menu-toggle');
 if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 await page.locator('#nav button[data-section="'+name+'"]').click({timeout:12000});
 await page.locator('#content').waitFor({state:'visible',timeout:12000});
 await page.waitForTimeout(300);
 const err=(await page.locator('#msg').innerText()).trim();
 assert(!err,name+' load error: '+err);
}
async function adminApprove(value){
 await section(admin,'Students');
 await admin.locator('#student-search').fill(username);
 const item=admin.locator('.student-row').filter({hasText:'@'+username});
 await item.waitFor({timeout:15000});
 const action=value?'Approve':'Suspend';
 await item.locator('button').filter({hasText:action}).click({timeout:12000});
 await admin.waitForTimeout(900);
 const err=(await admin.locator('#msg').innerText()).trim();
 assert(!err,'admin approval toggle: '+err);
}
try{
 ({page:student,context:sc}=await open());
 await student.locator('#register').click();
 for(const [name,value] of Object.entries({name:'QA Publication Student',username,password,confirm_password:password})){
   await student.locator('#signup [name="'+name+'"]').fill(value);
 }
 await student.locator('#signup button[type=submit]').click();
 await student.getByText('Registration successful!',{exact:false}).waitFor({timeout:30000});
 created=true;
 console.log('PASS REAL PUBLISH: isolated registration (QA_USERNAME='+username+')');

 ({page:admin,context:ac}=await open());
 await login(admin,process.env.QA_ADMIN_EMAIL,process.env.QA_ADMIN_PASSWORD);
 await admin.locator('#nav button[data-section=Students]').waitFor({timeout:30000});
 await adminApprove(true); approved=true;
 console.log('PASS REAL PUBLISH: admin approved QA student');
 await login(student,username,password);
 await student.locator('#nav button[data-section=Dashboard]').waitFor({timeout:30000});
 const studentId=await student.evaluate(async()=>{
   const {data,error}=await db.auth.getUser();
   if(error)throw error;
   return data.user.id;
 });
 await section(student,'Exams');
 const exam=student.locator('article').filter({hasText:examTitle}).first();
 await exam.locator('button[data-action=attempt]').click();
 await student.locator('#attempt').waitFor();
 await student.locator('#attempt input[type=radio][value="4"]').check();
 await student.locator('#attempt textarea').first().fill('2+2 is 4, by addition');
 await student.locator('#attempt button').filter({hasText:'Submit test'}).click();
 await student.locator('#content h2').filter({hasText:'Submitted'}).waitFor({timeout:20000});
 console.log('PASS REAL PUBLISH: real student exam submitted');

 await section(student,'Results');
 assert(!(await student.locator('#content').innerText()).includes(examTitle),'unpublished result visible');
 console.log('PASS REAL PUBLISH: unpublished result hidden');

 await section(admin,'Results');
 let card=admin.locator('article').filter({hasText:examTitle}).filter({hasText:studentId}).first();
 const grade=card.locator('form[data-grade]').first();
 await grade.waitFor({timeout:15000});
 await grade.locator('input[name=marks]').fill('2.5');
 await grade.locator('textarea[name=feedback]').fill('QA graded');
 await grade.locator('button').click();
 await admin.waitForTimeout(950);
 const err1=(await admin.locator('#msg').innerText()).trim();
 assert(!err1,'grading UI error: '+err1);
 await section(admin,'Results');
 card=admin.locator('article').filter({hasText:examTitle}).filter({hasText:studentId}).first();
 const persisted=await card.locator('form[data-grade] input[name=marks]').first().inputValue();
 assert(Number(persisted)===2.5,'saved grade not reflected after refetch: '+persisted);
 console.log('PASS REAL PUBLISH: actual subjective grade persisted in admin Results');
 const publish=card.locator('form[data-exam]:not([data-grade])').first();
 await publish.locator('textarea[name=feedback]').fill('QA final published');
 await publish.locator('button').click();
 await admin.waitForTimeout(1100);
 const err2=(await admin.locator('#msg').innerText()).trim();
 assert(!err2,'result publication error: '+err2);
 console.log('PASS REAL PUBLISH: real admin Publish result click succeeded');

 await section(student,'Results');
 let text=await student.locator('#content').innerText();
 if(!text.includes(examTitle)){await student.waitForTimeout(900);await section(student,'Results');text=await student.locator('#content').innerText();}
 assert(text.includes(examTitle),'published result not visible');
 assert(text.includes('4.5'),'published total 4.5 not visible');
 assert(text.includes('QA final published'),'published feedback not visible');
 assert(text.includes('QA graded'),'subjective feedback not visible');
 console.log('PASS REAL PUBLISH: student sees published 4.5 total and both feedback entries');
}finally{
 try{
   if(approved&&admin&&!admin.isClosed()){
     await adminApprove(false);
     cleanupRequested=true;
     console.log('PASS REAL PUBLISH CLEANUP: admin suspension request accepted');
   }
 }catch(e){console.error('REAL PUBLISH CLEANUP ATTENTION: '+e.message)}
 if(created)console.log('QA_USERNAME_FOR_SQL_CHECK='+username);
 console.log('QA_SUSPENSION_REQUESTED='+cleanupRequested);
 await sc?.close();
 await ac?.close();
 await browser.close();
}
