import { chromium } from 'playwright';
import { randomBytes } from 'node:crypto';
const site=process.env.QA_SITE_URL||'https://x500334-arch.github.io/mission-board-exam/';
if(!process.env.QA_ADMIN_EMAIL||!process.env.QA_ADMIN_PASSWORD)throw Error('QA admin secrets required');
const browser=await chromium.launch();
const username='qaend'+randomBytes(5).toString('hex');
const password=randomBytes(24).toString('base64url')+'Aa9!';
const examTitle='QA_E2E_20261203_PRIVATE';
const homeworkTitle='QA_E2E_20261203_HOMEWORK';
const studentPdf='%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n';
let student,admin,sc,ac,approved=false,created=false;
function assert(x,msg){if(!x)throw Error(msg)}
async function open(){const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();const r=await page.goto(site,{waitUntil:'domcontentloaded'});assert(r?.ok(),'HTTP '+r?.status());await page.locator('#auth').waitFor();return {context,page}}
async function login(page,name,pwd){await page.locator('#auth input[name=username]').fill(name);await page.locator('#auth input[name=password]').fill(pwd);await page.locator('#auth button[type=submit]').click()}
async function nav(page,key){if(await page.locator('#menu-toggle').isVisible() && await page.locator('#menu-toggle').getAttribute('aria-expanded')!=='true')await page.locator('#menu-toggle').click();await page.locator('#nav button[data-section="'+key+'"]').click();await page.waitForTimeout(220);const error=(await page.locator('#msg').innerText()).trim();assert(!error,key+' page error: '+error)}
async function waitNoError(page){const msg=(await page.locator('#msg').innerText()).trim();assert(!msg,'UI: '+msg)}
async function signedPdf(page,bucket,path){const r=await page.evaluate(async ({bucket,path})=>{const {data,error}=await db.storage.from(bucket).createSignedUrl(path,120);return {url:data?.signedUrl,error:error?.message}}, {bucket,path});assert(r.url,'signed URL '+bucket+' failed: '+r.error);const download=await page.request.get(r.url);assert(download.ok(),'signed URL not downloadable '+download.status());const body=await download.body();assert(body.toString().includes('%PDF-1.4'),'signed URL content mismatch');}
async function approve(value){await nav(admin,'Students');await admin.locator('#student-search').fill(username);const row=admin.locator('.student-row').filter({hasText:'@'+username});await row.waitFor();const target=row.locator('button');const current=await target.textContent();if(current.includes(value?'Approve':'Suspend'))await target.click();await admin.waitForTimeout(550);await waitNoError(admin)}
try{
 ({context:sc,page:student}=await open());
 await student.locator('#register').click();
 for(const [name,value] of Object.entries({name:'QA Isolated Verification',username,password,confirm_password:password}))await student.locator('#signup [name="'+name+'"]').fill(value);
 await student.locator('#signup button[type=submit]').click();
 await student.getByText('Registration successful!',{exact:false}).waitFor({timeout:30000});created=true;
 console.log('REAL_E2E: QA account registered (username='+username+'; password NOT printed)');
 ({context:ac,page:admin}=await open());
 await login(admin,process.env.QA_ADMIN_EMAIL,process.env.QA_ADMIN_PASSWORD);
 await admin.locator('#nav button[data-section=Students]').waitFor({timeout:30000});
 await approve(true);approved=true;
 console.log('PASS REAL_E2E: admin approved isolated student');

 await login(student,username,password);
 await student.locator('#nav button[data-section=Dashboard]').waitFor({timeout:30000});
 await nav(student,'Homework');
 const workCard=student.locator('article').filter({hasText:homeworkTitle}).last();
 const homeworkForm=workCard.locator('form[data-resource]');
 await homeworkForm.locator('textarea[name=answer]').fill('Isolated real QA PDF submission');
 await homeworkForm.locator('input[type=file]').setInputFiles({name:'qa-homework.pdf',mimeType:'application/pdf',buffer:Buffer.from(studentPdf)});
 await homeworkForm.locator('button').click();
 await student.locator('#content').getByText('Submitted',{exact:true}).first().waitFor({timeout:20000});
 console.log('PASS REAL_E2E: live private homework PDF uploaded and submission saved');

 await nav(student,'Exams');
 const examCard=student.locator('article').filter({hasText:examTitle}).last();
 await examCard.locator('button[data-action=attempt]').click();
 await student.locator('#attempt').waitFor();
 await student.locator('#attempt input[type=radio][value="4"]').check();
 await student.locator('#attempt textarea').first().fill('Because two plus two equals four.');
 await student.locator('#answer-sheet').setInputFiles({name:'qa-exam.pdf',mimeType:'application/pdf',buffer:Buffer.from(studentPdf)});
 await student.getByText('Answer sheet uploaded privately.').waitFor({timeout:25000});
 await student.locator('#attempt button').filter({hasText:'Submit test'}).click();
 await student.locator('#content h2').filter({hasText:'Submitted'}).waitFor({timeout:20000});
 console.log('PASS REAL_E2E: real MCQ + subjective exam and private PDF submitted');
 await nav(student,'Results');
 assert(!(await student.locator('#content').innerText()).includes(examTitle),'unpublished result leaked to student');
 console.log('PASS REAL_E2E: result withheld before publish');

 await nav(admin,'Homework');
 const adminHome=admin.locator('article').filter({hasText:homeworkTitle}).last();
 const submittedForm=adminHome.locator('form[data-student]').first();
 await submittedForm.waitFor({timeout:20000});
 const homePath=await submittedForm.locator('[data-homework-file]').getAttribute('data-homework-file');
 assert(homePath,'homework private file path absent');
 await signedPdf(admin,'homework-files',homePath);
 await submittedForm.locator('input[name=marks]').fill('5');
 await submittedForm.locator('textarea[name=feedback]').fill('QA homework verified');
 await submittedForm.locator('button').filter({hasText:'Save feedback'}).click();
 console.log('PASS REAL_E2E: admin downloaded signed private homework PDF and marked homework');

 await nav(admin,'Results');
 const examResultCard=admin.locator('article').filter({hasText:examTitle}).first();
 const sheetPath=await examResultCard.locator('[data-sheet]').getAttribute('data-sheet');
 assert(sheetPath,'exam private sheet path absent');
 await signedPdf(admin,'exam-answer-sheets',sheetPath);
 const grade=examResultCard.locator('form[data-grade]').first();
 await grade.locator('input[name=marks]').fill('2.5');
 await grade.locator('textarea[name=feedback]').fill('QA subjective verified');
 await grade.locator('button').click();
 await admin.waitForTimeout(600);
 const freshCard=admin.locator('article').filter({hasText:examTitle}).first();
 const publish=freshCard.locator('form[data-exam]:not([data-grade])');
 await publish.locator('textarea[name=feedback]').fill('QA published checked');
 await publish.locator('button').click();
 await admin.waitForTimeout(750);await waitNoError(admin);
 console.log('PASS REAL_E2E: admin downloaded real exam PDF, saved subjective grade, published result');

 await nav(student,'Results');
 const visible=await student.locator('#content').innerText();
 assert(visible.includes(examTitle),'published test not visible to student');
 assert(visible.includes('4.5'),'server score should total MCQ 2 plus subjective 2.5: '+visible.slice(0,360));
 assert(visible.includes('QA published checked'),'feedback missing');
 console.log('PASS REAL_E2E: student sees real published total 4.5, subjective grade and feedback');
 const downloadUnauthorized=await student.request.get('https://kvihybipzycsokikttig.supabase.co/storage/v1/object/authenticated/exam-answer-sheets/'+sheetPath);
 // This raw URL has no auth token. The upload remains private unless a token or short-lived signed URL is presented.
 assert([400,401,403].includes(downloadUnauthorized.status()),'private raw object unexpectedly readable via unauthenticated request '+downloadUnauthorized.status());
 console.log('PASS REAL_E2E: unsigned private file URL blocked ('+downloadUnauthorized.status()+')');
}finally{
 try{if(approved&&admin&&!admin.isClosed()){await approve(false);console.log('REAL_E2E CLEANUP: admin suspension requested')}}catch(e){console.error('REAL_E2E CLEANUP ATTENTION:',e.message)}
 if(created)console.log('REAL_E2E ACCOUNT_USERNAME_FOR_SQL_CLEANUP='+username);
 await sc?.close();await ac?.close();await browser.close();
}
