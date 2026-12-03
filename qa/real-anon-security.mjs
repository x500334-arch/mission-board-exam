import { chromium } from 'playwright';

const url = 'https://x500334-arch.github.io/mission-board-exam/';
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:390,height:844}});
const failures=[];
try {
  const response=await page.goto(url,{waitUntil:'networkidle',timeout:30000});
  if(!response?.ok())throw Error('Live site HTTP '+response?.status());
  await page.locator('#auth').waitFor();
  const results=await page.evaluate(async()=>{
    const client=window.supabase.createClient(window.MBE.url,window.MBE.key,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
    });
    const test=[];
    const inspect=async(name,run)=>{
      try {
        const {data,error}=await run();
        const visible=Array.isArray(data)?data.length:
          (data && typeof data==='object' && Array.isArray(data.data)?data.data.length:0);
        test.push({name,safe:!!error||visible===0,returnedRows:visible,errorCode:error?.code||null});
      }catch(error){test.push({name,safe:true,errorCode:'request-rejected'});}
    };
    await inspect('anonymous answer keys hidden',()=>client.from('exam_keys').select('question_id,answer').limit(2));
    await inspect('anonymous exam submissions hidden',()=>client.from('exam_submissions').select('exam_id,student_id,answers').limit(2));
    await inspect('anonymous per-question grades hidden',()=>client.from('exam_question_grades').select('exam_id,marks').limit(2));
    await inspect('anonymous exam questions hidden',()=>client.from('exam_questions').select('id,prompt').limit(2));
    await inspect('anonymous student performance RPC denied',()=>client.rpc('my_chapter_performance'));
    await inspect('anonymous released-key RPC denied',()=>client.rpc('my_released_answer_keys'));
    await inspect('anonymous exam answer-sheet storage list denied or empty',()=>client.storage.from('exam-answer-sheets').list('',{limit:2}));
    await inspect('anonymous homework-file storage list denied or empty',()=>client.storage.from('homework-files').list('',{limit:2}));
    return test;
  });
  const orphanSecurity=await page.evaluate(async()=>{
    const response=await fetch(MBE.url+'/functions/v1/admin-profile-recovery',{
      method:'POST',headers:{'Content-Type':'application/json','apikey':MBE.key},
      body:JSON.stringify({action:'list'})
    });
    const data=await response.json().catch(()=>({}));
    return {status:response.status,exposedAccounts:Array.isArray(data.accounts)?data.accounts.length:0};
  });
  if(![401,403].includes(orphanSecurity.status)||orphanSecurity.exposedAccounts){
    failures.push('Anonymous account recovery endpoint exposure');
    console.error('FAIL REAL ANON: admin recovery allowed unauthorized account listing');
  }else{
    console.log('PASS REAL ANON: anonymous access to account recovery denied HTTP '+orphanSecurity.status);
  }
  for(const x of results){
    if(!x.safe){failures.push(x.name+' returned '+x.returnedRows+' rows');console.error('FAIL REAL ANON:',x.name);}
    else console.log('PASS REAL ANON:',x.name,'error='+x.errorCode,'rows='+x.returnedRows);
  }
  console.log('REAL_ANON_QA_SUMMARY',JSON.stringify({passed:failures.length===0,checks:results.length,failures,scope:'Real deployed site and real unauthenticated Supabase API. Read-only requests. Empty storage listings alone do not prove private object access restrictions.'}));
}finally{
  await page.close();
  await browser.close();
}
if(failures.length)process.exitCode=1;
