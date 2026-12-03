import {chromium} from 'playwright';
if(!process.env.QA_ADMIN_EMAIL||!process.env.QA_ADMIN_PASSWORD)throw Error('QA admin secrets missing');
const files=[
['homework-files','6/ba829f6a-6989-42d6-abe3-300cc456f84f/6582c14b-68eb-4128-bc0e-c57cd40d6977-qa-homework.pdf'],
['exam-answer-sheets','28/ba829f6a-6989-42d6-abe3-300cc456f84f/19f87fab-ff9b-4e21-845f-3c96d36ddb3f-qa-exam.pdf']
];
const browser=await chromium.launch();
try{
 const page=await browser.newPage();
 await page.goto('https://x500334-arch.github.io/mission-board-exam/',{waitUntil:'domcontentloaded'});
 await page.locator('#auth input[name=username]').fill(process.env.QA_ADMIN_EMAIL);
 await page.locator('#auth input[name=password]').fill(process.env.QA_ADMIN_PASSWORD);
 await page.locator('#auth button[type=submit]').click();
 await page.locator('#nav button[data-section=Dashboard]').waitFor({timeout:30000});
 for(const [bucket,path] of files){
  const result=await page.evaluate(async({bucket,path})=>{
   const r=await db.storage.from(bucket).remove([path]);
   return {error:r.error?.message||null,deleted:r.data?.length||0};
  },{bucket,path});
  if(result.error||result.deleted!==1)throw Error('Storage cleanup failed: '+bucket+' '+JSON.stringify(result));
  console.log('PASS STORAGE CLEANUP:',bucket,'1 QA PDF deleted using real Storage API');
 }
}finally{await browser.close()}
