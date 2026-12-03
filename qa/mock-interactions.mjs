import { chromium } from 'playwright';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await mkdir('qa-artifacts',{recursive:true});
const site='https://x500334-arch.github.io/mission-board-exam/';
const uid='11111111-1111-4111-8111-111111111111';
const fixtures={
 subjects:[{id:1,name:'Mathematics'}],
 resources:[{id:91,subject_id:1,board:'CBSE',kind:'Homework',chapter:'QA',title:'Mock homework PDF',published:true,body:'Sample answer'}],
 exams:[{id:81,subject_id:1,title:'Mock E2E exam',chapter:'QA',board:'CBSE',starts:'2026-01-01T00:00:00Z',ends:'2030-01-01T00:00:00Z',approved:true,key_released:false}],
 exam_questions:[{id:810,exam_id:81,prompt:'Mock 2 + 2?',choices:['3','4'],marks:2},{id:811,exam_id:81,prompt:'Explain mock solution',choices:[],marks:3}],
 exam_submissions:[], exam_question_grades:[], homework_submissions:[], completions:[], doubts:[], exam_keys:[],
};
const failures=[];
async function check(name,fn){try{await fn();console.log('PASS MOCK INTERACTION:',name)}catch(e){failures.push(name+': '+e.message);console.error('FAIL MOCK INTERACTION:',name,e.message)}}
function expect(ok,msg){if(!ok)throw Error(msg)}
async function fresh(role,overrides={}){
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('**/supabase.min.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
 await context.addInitScript(({role,uid,fixtures,overrides})=>{
  const profile={id:uid,role,name:'Mock '+role,approved:true,board:'CBSE',medium:'English'};
  const data=structuredClone({...fixtures,...overrides});
  const ops=[];const result=data=>({data,error:null});
  const tableQuery=table=>{
   let filters=[],single=false;
   const chain={
    select(){return chain},
    eq(key,val){filters.push(row=>String(row[key])===String(val));return chain},
    in(key,values){filters.push(row=>values.includes(row[key]));return chain},
    order(){return chain},
    limit(){return chain},
    maybeSingle(){return Promise.resolve(result(table==='profiles'?profile:null))},
    single(){single=true;return Promise.resolve(result(get()[0]||null))},
    insert(row){
     const arr=Array.isArray(row)?row:[row];
     for(const x of arr){
      if(table==='exam_submissions'){
       x.score=(x.answers?.['810']==='4'?2:0);
       x.mcq_score=x.score;x.published=false;x.feedback='';
      }
      data[table].push({...x});
      ops.push({action:'insert',table,row:{...x}});
     }
     return {select(){return {single:()=>Promise.resolve(result(arr[0]))}},then(ok,fail){return Promise.resolve(result(arr)).then(ok,fail)}};
    },
    update(values){return {eq(key,val){filters.push(x=>String(x[key])===String(val));return this},then(ok,fail){let rows=data[table].filter(x=>filters.every(f=>f(x)));rows.forEach(x=>Object.assign(x,values));ops.push({action:'update',table,values,rows:rows.length});return Promise.resolve(result(rows)).then(ok,fail)}}},
    upsert(row){let exists=data[table].find(x=>x.exam_id===row.exam_id&&x.student_id===row.student_id&&x.question_id===row.question_id);if(exists)Object.assign(exists,row);else data[table].push({...row});ops.push({action:'upsert',table,row});return Promise.resolve(result(row))},
    then(ok,fail){return Promise.resolve(result(get())).then(ok,fail)}
   };
   function get(){return (data[table]||[]).filter(x=>filters.every(f=>f(x)))}
   return chain;
  };
  window.__qa={data,ops,uploads:[],signed:[]};
  window.supabase={createClient:()=>({
   auth:{getSession:async()=>result({session:{access_token:'mock'}}),getUser:async()=>result({user:{id:uid}}),signOut:async()=>result(null)},
   from:tableQuery,
   rpc:async(name)=>result(name==='my_released_answer_keys'?[]:[]),
   storage:{from:bucket=>({
    async upload(path,file,opts){window.__qa.uploads.push({bucket,path,size:file.size,type:file.type});return result({path})},
    async createSignedUrl(path){window.__qa.signed.push({bucket,path});return result({signedUrl:'https://example.invalid/qa-file'})}
   })}
  })};
 },{role,uid,fixtures,overrides});
 const page=await context.newPage();
 const response=await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
 expect(response?.ok(),'site HTTP '+response?.status());
 await page.locator('#nav button').first().waitFor();
 return {context,page};
}
await check('student submits mock exam with MCQ and subjective answer',async()=>{
 const {context,page}=await fresh('student');
 try{
  await page.locator('#menu-toggle').click();
  await page.locator('#nav button[data-section="Exams"]').click();
  await page.locator('button[data-action="attempt"]').click();
  await page.locator('input[type="radio"][value="4"]').check();
  await page.locator('#attempt textarea[name="811"]').fill('Mock explanation');
  await page.locator('#attempt button').filter({hasText:'Submit test'}).click();
  await page.locator('#content h2').filter({hasText:'Submitted'}).waitFor();
  const v=await page.evaluate(()=>window.__qa);
  expect(v.data.exam_submissions.length===1,'submission count');
  expect(v.data.exam_submissions[0].answers['810']==='4','MCQ answer missing');
  expect(v.data.exam_submissions[0].answers['811']==='Mock explanation','subjective answer missing');
  expect(v.data.exam_submissions[0].score===2,'mock grading score');
 }finally{await context.close()}
});
await check('student uploads PDF into private mock homework bucket',async()=>{
 const {context,page}=await fresh('student');
 try{
  await page.locator('#menu-toggle').click();
  await page.locator('#nav button[data-section="Homework"]').click();
  const form=page.locator('form[data-resource="91"]');
  await form.locator('input[name="homework_file"]').setInputFiles({name:'qa.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nQA ONLY\n')});
  await form.locator('button').filter({hasText:'Submit homework'}).click();
  await page.locator('#content').getByText('Submitted',{exact:true}).waitFor();
  const v=await page.evaluate(()=>window.__qa);
  expect(v.uploads.length===1,'expected private upload');
  expect(v.uploads[0].bucket==='homework-files','wrong bucket');
  expect(v.uploads[0].path.startsWith('91/'+uid+'/'),'bad owner path');
  expect(v.data.homework_submissions[0].file_path===v.uploads[0].path,'file path mismatch');
 }finally{await context.close()}
});
await check('admin saves question grade and publishes mock result',async()=>{
 const submitted=[{exam_id:81,student_id:uid,answers:{810:'4',811:'Mock response',_file:'81/'+uid+'/fake.pdf'},score:2,mcq_score:2,published:false,feedback:'',exams:{title:'Mock E2E exam'}}];
 const {context,page}=await fresh('admin',{exam_submissions:submitted});
 try{
  await page.locator('#menu-toggle').click();
  await page.locator('#nav button[data-section="Results"]').click();
  const form=page.locator('form[data-grade="1"]');
  await form.locator('input[name=marks]').fill('2.5');
  await form.locator('textarea[name=feedback]').fill('Good reasoning');
  await form.locator('button').click();
  await page.waitForFunction(()=>window.__qa.data.exam_question_grades.length===1);
  const publish=page.locator('form[data-exam="81"]:not([data-grade])');
  await publish.locator('textarea[name=feedback]').fill('Checked');
  await publish.locator('button').click();
  await page.waitForFunction(()=>window.__qa.data.exam_submissions[0].published===true);
  const v=await page.evaluate(()=>window.__qa);
  expect(v.data.exam_question_grades[0].marks===2.5,'grade missing');
  expect(v.data.exam_submissions[0].feedback==='Checked','feedback missing');
 }finally{await context.close()}
});
await check('admin reviews homework and requests private signed URL',async()=>{
 const home=[{resource_id:91,student_id:uid,answer:'Mock answer',marks:null,feedback:'',file_path:'91/'+uid+'/fake.pdf'}];
 const {context,page}=await fresh('admin',{homework_submissions:home});
 try{
  await page.locator('#menu-toggle').click();
  await page.locator('#nav button[data-section="Homework"]').click();
  await page.locator('button[data-homework-file]').click();
  await page.waitForFunction(()=>window.__qa.signed.length===1);
  const form=page.locator('form[data-resource="91"]');
  await form.locator('input[name=marks]').fill('4');
  await form.locator('textarea[name=feedback]').fill('Checked');
  await form.locator('button').filter({hasText:'Save feedback'}).click();
  await page.waitForFunction(()=>window.__qa.data.homework_submissions[0].marks===4);
  const v=await page.evaluate(()=>window.__qa);
  expect(v.signed[0].bucket==='homework-files','wrong signed bucket');
 }finally{await context.close()}
});
await browser.close();
console.log('MOCK_E2E_SUMMARY',JSON.stringify({passed:failures.length===0,failures,scope:'Real live UI, mocked Supabase Auth/DB/Storage APIs. No real data or uploaded bytes.'}));
if(failures.length)process.exitCode=1;
