import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const site = 'https://x500334-arch.github.io/mission-board-exam/';
const browser = await chromium.launch({ headless: true });
await mkdir('qa-artifacts', {recursive:true});
let failures = [];
const labelsAdmin=['Dashboard','Students','Subjects','Add resource','Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class','Exams','Results','Doubts'];
const labelsStudent=['Dashboard','Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class','Progress','Exams','Results','Doubts'];
for(const role of ['admin','student']) {
 const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('**/supabase.min.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
 await context.addInitScript(({role})=>{
  const id='11111111-1111-4111-8111-111111111111';
  const profile={id,role,name:'QA '+role,board:'CBSE',medium:'English',approved:true};
  const fixtures={profiles:[profile],subjects:[{id:1,name:'Mathematics'},{id:2,name:'Science'}],resources:[],completions:[],homework_submissions:[],exam_submissions:[],exam_question_grades:[],exam_questions:[],doubts:[],exams:[]};
  const response=(data)=>({data,error:null});
  const query=table=>{
    const chain={
      select(){return chain;},order(){return chain;},eq(){return chain;},in(){return chain;},limit(){return chain;},
      maybeSingle(){return Promise.resolve(response(table==='profiles'?profile:null));},
      single(){return Promise.resolve(response((fixtures[table]||[])[0]||null));},
      then(ok,fail){return Promise.resolve(response(fixtures[table]||[])).then(ok,fail);}
    };
    return chain;
  };
  window.supabase={createClient:()=>({
    auth:{
      getSession:async()=>response({session:{access_token:'mock'}}),
      getUser:async()=>response({user:{id}}),
      signOut:async()=>response(null)
    },
    from:query,
    rpc:async()=>response([]),
    storage:{from:()=>({createSignedUrl:async()=>response({signedUrl:'https://example.invalid/mock'})})}
  })};
 },{role});
 const page=await context.newPage();
 try{
  const response=await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  if(!response?.ok())throw new Error('Website HTTP '+response?.status());
  await page.locator('#nav button').first().waitFor({timeout:20000});
  const expected=role==='admin'?labelsAdmin:labelsStudent;
  const actual=await page.locator('#nav button').count();
  if(actual!==expected.length)throw new Error('Navigation expected '+expected.length+', found '+actual);
  for(const section of expected){
    // The mobile sidebar is off-canvas by default and collapses on navigation.
    const menu=page.locator('#menu-toggle');
    if(await menu.isVisible() && await menu.getAttribute('aria-expanded')!=='true')await menu.click();
    await page.locator('#nav button[data-section="'+section+'"]').click();
    await page.waitForTimeout(120);
    const heading=await page.locator('#content h2').first().innerText({timeout:3000});
    const wanted=section==='Dashboard'?'Welcome back':section==='Students'?'Student approvals':section==='Exams'?'Scheduled Tests':section==='Progress'?'Study progress':section;
    if(!heading.includes(wanted))throw new Error(section+' rendered '+heading);
    const message=await page.locator('#msg').innerText();
    if(message.trim())throw new Error(section+' error: '+message);
    const dimensions=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
    if(dimensions.scroll>dimensions.client+2)throw new Error(section+' horizontal overflow '+JSON.stringify(dimensions));
  }
  await page.screenshot({path:'qa-artifacts/'+role+'-mock-mobile.png',fullPage:true});
  console.log('PASS: '+role+' mock-role frontend navigation '+expected.length+'/'+expected.length+' on 390px mobile');
 }catch(error){failures.push(role+': '+error.message);console.error('FAIL: '+role,error.message);}
 finally{await context.close();}
}
await browser.close();
console.log('MOCK_DASHBOARD_SUMMARY',JSON.stringify({failures,scope:'mock auth/data, real live UI rendering; NOT actual Supabase authentication'}));
if(failures.length)process.exitCode=1;
