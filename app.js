const app=document.querySelector('#app');const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const theme=document.querySelector('#theme');document.documentElement.classList.toggle('dark',localStorage.theme==='dark');theme.onclick=()=>{document.documentElement.classList.toggle('dark');localStorage.theme=document.documentElement.classList.contains('dark')?'dark':'light'};
const registrationPasswordError=password=>password.length<6?'Use at least 6 characters for your password.':null;
const ready=MBE.url&&MBE.key&&window.supabase;const db=ready?supabase.createClient(MBE.url,MBE.key):null;let profile,subjects=[];const kinds=['Lecture','Notes','Question Bank','Board Paper','Study Plan','Announcement','Homework','Class'];const options=xs=>xs.map(x=>`<option>${esc(x)}</option>`).join('');const msg=t=>{document.querySelector('#msg').textContent=t};const check=r=>{if(r.error)throw r.error;return r.data};const run=fn=>async e=>{e?.preventDefault();try{await fn(e)}catch(err){msg(err.code==='over_email_send_rate_limit'||/email rate limit/i.test(err.message)?'Email sending limit reached. Try later or contact your admin for account setup.':err.message)}};
const USERNAME_PATTERN=/^[a-z][a-z0-9_]{3,23}$/;
async function usernameAuth(action,info){
 const response=await fetch(MBE.url+'/functions/v1/account-auth',{method:'POST',headers:{'Content-Type':'application/json','apikey':MBE.key},body:JSON.stringify({action,...info})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||'Account request failed');
 return data;
}
async function submitAuth(event, action){
 const form=event.currentTarget;
 if(form.getAttribute('aria-busy')==='true')return;
 const button=form.querySelector('[type="submit"]');
 const label=button.textContent;
 form.setAttribute('aria-busy','true');
 button.disabled=true;
 button.textContent='Please wait…';
 msg('');
 try{await action()}finally{
   form.removeAttribute('aria-busy');
   button.disabled=false;
   button.textContent=label;
 }
}
function login(){
 app.innerHTML=`<div class="auth-layout"><aside class="auth-promo"><div class="portal-art" aria-hidden="true"><span>∑</span><strong>10</strong><span>π</span></div><div class="portal-welcome"><h1>Welcome to<br>Mission Board Exam</h1><p>Your Class 10 student portal</p></div></aside><div class="auth-area"><div class="auth-card"><h2 id="auth-title">Login</h2><p id="auth-subtitle" class="muted">Enter your account details.</p><form id="auth"><label>Username<input name="username" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><label class="password-visibility"><input type="checkbox" id="show-password"> Show password</label><button class="primary-action" type="submit" id="login-submit">Login</button></form><form id="signup" hidden><label>Full name<input name="name" placeholder="Your full name" required minlength="2" maxlength="90"></label><label>Choose username<input name="username" autocomplete="username" minlength="4" maxlength="24" required></label><label>Create password<input name="password" type="password" minlength="6" maxlength="128" autocomplete="new-password" required></label><label>Confirm password<input name="confirm_password" type="password" minlength="6" maxlength="128" autocomplete="new-password" required></label><div class="form-grid"><label>Board<select name="board">${options(['CBSE','HBSE'])}</select></label><label>Medium<select name="medium">${options(['Hindi','English','Bilingual'])}</select></label></div><button class="primary-action" type="submit">Create student account <span>→</span></button><p class="muted caption">Your account needs admin approval before access.</p></form><div class="auth-switch"><button type="button" id="register">Sign up</button><button type="button" id="back-login" hidden>Back to sign in</button></div><p class="muted caption">Existing accounts can also sign in with their original email.</p><p id="msg" role="status"></p></div></div></div>`;
 const signIn=document.querySelector('#auth'),signUp=document.querySelector('#signup'),reg=document.querySelector('#register'),back=document.querySelector('#back-login');
 const swap=creating=>{signIn.hidden=creating;signUp.hidden=!creating;reg.hidden=creating;back.hidden=!creating;document.querySelector('#auth-title').textContent=creating?'Create student account':'Login';document.querySelector('#auth-subtitle').textContent=creating?'Choose a username. Your admin will approve your account.':'Enter your account details.';msg('')};
 document.querySelector("#show-password").onchange=e=>{signIn.elements.password.type=e.target.checked?"text":"password"};
 reg.onclick=()=>swap(true);back.onclick=()=>swap(false);
 signIn.onsubmit=run(async e=>{await submitAuth(e,async()=>{const f=new FormData(e.target),username=String(f.get('username')||'').trim().toLowerCase(),password=String(f.get('password')||'');if(username.includes('@')){check(await db.auth.signInWithPassword({email:username,password}))}else{if(!USERNAME_PATTERN.test(username))throw Error('Invalid username or password.');const tokens=await usernameAuth('login',{username,password});check(await db.auth.setSession({access_token:tokens.access_token,refresh_token:tokens.refresh_token}))}await boot()})});
 signUp.onsubmit=run(async e=>{await submitAuth(e,async()=>{const v=Object.fromEntries(new FormData(e.target));v.username=String(v.username||'').trim().toLowerCase();if(!USERNAME_PATTERN.test(v.username))throw Error('Username: start with a letter, use 4–24 letters, numbers or underscores.');const error=registrationPasswordError(String(v.password||''));if(error)throw Error(error);if(v.password!==v.confirm_password)throw Error('Passwords do not match.');delete v.confirm_password;await usernameAuth('register',v);signUp.reset();swap(false);msg('Registration successful! Your account is waiting for administrator approval.')})});
 if(!ready){msg('Setup required: project configuration unavailable.');app.querySelectorAll('form button').forEach(b=>b.disabled=true)}
}
async function boot(){if(!db)return login();const session=check(await db.auth.getSession()).session;if(!session)return login();const u=check(await db.auth.getUser()).user;if(!u)return login();profile=check(await db.from('profiles').select('*').eq('id',u.id).maybeSingle());if(!profile){app.innerHTML=`<section><h2>Student profile</h2><form id="profile"><label>Name<input name="name" required></label><label>Board<select name="board">${options(['CBSE','HBSE'])}</select></label><label>Medium<select name="medium">${options(['Hindi','English','Bilingual'])}</select></label><button>Request approval</button><button type="button" id="profilelogout">Logout</button></form><p id="msg"></p></section>`;document.querySelector("#profilelogout").onclick=run(async()=>{check(await db.auth.signOut());login()});document.querySelector('#profile').onsubmit=run(async e=>{check(await db.from('profiles').insert({id:u.id,...Object.fromEntries(new FormData(e.target))}));await boot()});return}if(!profile.approved){app.innerHTML='<div class="pending-wrap"><section class="pending-panel"><div class="pending-icon">⏳</div><span class="eyebrow">ACCOUNT REVIEW</span><h2>Waiting for admin approval</h2><p>Your registration is complete. The administrator needs to approve your account before you can open the student dashboard.</p><div class="button-row"><button id="refresh">Check approval</button><button class="button-quiet" id="out">Sign out</button></div><p id="msg" role="status"></p></section></div>';document.querySelector('#refresh').onclick=run(boot);document.querySelector('#out').onclick=run(async()=>{await db.auth.signOut();login()});return}subjects=check(await db.from('subjects').select('*').order('name'));await dashboard()}
const navLabels={"Mission Hub":"Mission Hub","Dashboard":"Overview","Students":"Students","Subjects":"Subjects","Add resource":"Add Resource","Lecture":"Lectures","Notes":"Notes","Question Bank":"Question Bank","Board Paper":"Board Papers","Study Plan":"Study Plan","Announcement":"Announcements","Homework":"Homework","Class":"Classes","Progress":"Progress","Exams":"Exams","Results":"Results","Doubts":"Doubts"};
const navGlyphs={"Mission Hub":"◈","Dashboard":"▦","Students":"♙","Subjects":"◈","Add resource":"＋","Lecture":"▶","Notes":"▤","Question Bank":"☷","Board Paper":"▣","Study Plan":"▥","Announcement":"◎","Homework":"✎","Class":"▦","Progress":"◉","Exams":"◷","Results":"▥","Doubts":"?"};
const navOrder=admin=>['Dashboard',...(admin?['Students','Subjects','Add resource']:[]),...kinds,...(admin?[]:['Progress']),'Exams','Results','Doubts'];
async function dashboard(){
 const admin=profile.role==='admin';
 app.innerHTML=`<div class="workspace" id="workspace"><aside class="sidebar"><div class="sidebar-brand"><span class="brand-icon">M</span><span><strong>Mission Board</strong><small>EXAM PLATFORM</small></span></div><div class="sidebar-caption">WORKSPACE</div><nav id="nav" aria-label="Main navigation"></nav><div class="sidebar-bottom"><div class="mini-avatar">${esc((profile.name||'S').charAt(0).toUpperCase())}</div><div class="account-brief"><b>${esc(profile.name)}</b><small>${admin?'Administrator':esc(profile.board)+' · Student'}</small><small>@${esc(profile.username||'legacy-account')}</small></div></div></aside><div class="dashboard-area"><div class="dashboard-topbar"><div class="topbar-left"><button id="menu-toggle" class="icon-button menu-button" aria-label="Open menu">☰</button><div><span class="eyebrow">MISSION BOARD EXAM</span><h2 id="page-label">Dashboard</h2></div></div><div class="topbar-right"><span class="role-pill">${admin?'ADMIN':'STUDENT'}</span><button id="out" class="button-quiet">Sign out</button></div></div><div class="dashboard-body"><div id="content"></div><p id="msg" role="status"></p></div></div><div class="sidebar-overlay" id="sidebar-overlay"></div><nav class="mobile-bottom-nav" id="mobile-bottom-nav" aria-label="Mobile app navigation"></nav></div>`;
 document.querySelector('#out').onclick=run(async()=>{check(await db.auth.signOut());login()});
 const workspace=document.querySelector('#workspace');
 const menu=document.querySelector('#menu-toggle');
 menu.setAttribute('aria-expanded','false');
 menu.setAttribute('aria-controls','nav');
 const setMenu=open=>{
   workspace.classList.toggle('nav-open',open);
   menu.setAttribute('aria-expanded',String(open));
   menu.setAttribute('aria-label',open?'Close menu':'Open menu');
 };
 menu.onclick=()=>setMenu(!workspace.classList.contains('nav-open'));
 document.querySelector('#sidebar-overlay').onclick=()=>setMenu(false);
 workspace.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&workspace.classList.contains('nav-open')){setMenu(false);menu.focus()}
 });
 const bottomNav=document.querySelector('#mobile-bottom-nav');
 const appTabs=admin?[
  ['Dashboard','▦','Home'],['Students','♙','Students'],['Exams','◷','Exams'],['Results','▥','Results'],['More','☷','More']
 ]:[
  ['Dashboard','▦','Home'],['Mission Hub','◈','Study'],['Exams','◷','Tests'],['Progress','◉','Progress'],['More','☷','More']
 ];
 for(const [section,glyph,label] of appTabs){
  const b=document.createElement('button');
  b.type='button';b.dataset.appSection=section;b.className='bottom-nav-link';
  b.setAttribute('aria-label',label);b.setAttribute('aria-current',section==='Dashboard'?'page':'false');
  b.innerHTML='<span class="bottom-nav-icon" aria-hidden="true">'+glyph+'</span><span>'+label+'</span>';
  b.onclick=()=>{
   if(section==='More'){setMenu(true);return;}
   if(section==='Mission Hub'){run(async()=>await navigate('Mission Hub'))();return;}
   document.querySelector('#nav button[data-section="'+section+'"]')?.click();
  };
  bottomNav.append(b);
 }
 function updateAppTabs(section){
  bottomNav.querySelectorAll('button').forEach(b=>{
   const active=b.dataset.appSection===section;
   b.classList.toggle('active',active);
   if(active)b.setAttribute('aria-current','page');
   else b.removeAttribute('aria-current');
  });
 }
 async function navigate(section){
  setMenu(false);
  msg('');
  await page(section);
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.section===section));
  document.querySelector('#page-label').textContent=section==='Mission Hub'?'Mission Hub':navLabels[section]||section;
  updateAppTabs(section);
 }
 window.__mbeNavigate=(section)=>navigate(section);
 const nav=document.querySelector('#nav');
 for(const k of navOrder(admin)){const b=document.createElement('button');b.className='nav-link';b.dataset.section=k;b.innerHTML='<span aria-hidden="true" class="nav-symbol">'+esc(navGlyphs[k]||'◇')+'</span><span>'+esc(navLabels[k]||k)+'</span>';b.onclick=run(async()=>await navigate(k));nav.append(b)}
 nav.querySelector('[data-section="Dashboard"]').click();
}
async function overview(el,admin){
 const tables=admin?['profiles','exams','homework_submissions','exam_submissions']:['resources','exams','homework_submissions','exam_submissions'];
 const values=await Promise.all(tables.map(async t=>check(await db.from(t).select('*'))));
 const cards=admin?[
  ['Registered students',values[0].filter(x=>x.role==='student').length,'01'],
  ['Pending approvals',values[0].filter(x=>x.role==='student'&&!x.approved).length,'02'],
  ['Scheduled exams',values[1].length,'03'],
  ['Student submissions',values[3].length,'04']
 ]:[
  ['Learning resources',values[0].length,'01'],
  ['Upcoming exams',values[1].filter(x=>new Date(x.ends)>new Date()).length,'02'],
  ['Homework submitted',values[2].length,'03'],
  ['Published results',values[3].filter(x=>x.published).length,'04']
 ];
 el.innerHTML=`<div class="welcome-banner"><div><span class="eyebrow">YOUR LEARNING WORKSPACE</span><h2>Welcome back, ${esc(profile.name)} <span class="wave">✦</span></h2><p>${admin?'Manage student requests, exams and resources from one place.':'Your next chapter starts here. Stay consistent and keep moving forward.'}</p></div><div class="banner-art" aria-hidden="true"><span>10</span><small>CBSE · HBSE</small></div></div><div class="section-heading"><div><h2>At a glance</h2><p class="muted">Your workspace summary</p></div></div><div class="stat-grid">${cards.map(([name,value,n])=>'<article class="stat-card"><span class="stat-icon">'+n+'</span><p>'+esc(name)+'</p><strong>'+value+'</strong></article>').join('')}</div><div class="section-heading"><div><h2>Quick actions</h2><p class="muted">Pick up where you left off</p></div></div><div class="quick-grid">${(admin?['Students','Exams','Results','Add resource']:['Mission Hub','Exams','Homework','Progress']).map((name,i)=>'<button class="quick-action" data-go="'+esc(name)+'"><span class="quick-icon">'+esc(navGlyphs[name])+'</span><strong>'+esc(navLabels[name])+'</strong><small>'+['Open workspace','Manage your tasks','Review and track','Explore resources'][i]+'</small><span class="quick-arrow">↗</span></button>').join('')}</div>`;
 el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>window.__mbeNavigate(b.dataset.go));
}
async function homework(el,admin,resources){
 const rows=check(await db.from('homework_submissions').select('*'));
 const section=document.createElement('section');
 section.innerHTML='<h2>Homework submissions / गृहकार्य जमा करें</h2>'+resources.filter(r=>r.published).map(r=>{
 const list=rows.filter(x=>x.resource_id===r.id);
 return '<article><h3>'+esc(r.title)+'</h3>'+(admin?
 list.map(x=>'<form data-resource="'+r.id+'" data-student="'+esc(x.student_id)+'"><p>Student: '+esc(x.student_id)+'</p><p>'+esc(x.answer)+'</p>'+(x.file_path?'<button type="button" data-homework-file="'+esc(x.file_path)+'">Open private attachment</button>':'')+'<label>Marks<input name="marks" type="number" min="0" step="0.5" required value="'+esc(x.marks)+'"></label><label>Feedback<textarea name="feedback">'+esc(x.feedback)+'</textarea></label><button>Save feedback</button></form>').join('')||'<p>No submissions yet.</p>':
 list.length?'<p>Submitted</p><p>Marks: '+esc(list[0].marks??'Pending')+'</p><p>'+esc(list[0].feedback)+'</p>'+(list[0].file_path?'<p>Private attachment submitted</p>':''):
 '<form data-resource="'+r.id+'"><label>Answer<textarea name="answer" maxlength="20000" placeholder="Write your homework answer or attach a file"></textarea></label><label>Optional PDF/JPG/PNG (max 10 MB)<input name="homework_file" type="file" accept="application/pdf,image/jpeg,image/png"></label><button>Submit homework</button></form>')+'</article>';
 }).join('');
 el.append(section);
 section.querySelectorAll('[data-homework-file]').forEach(b=>b.onclick=run(async()=>{
  const signed=check(await db.storage.from('homework-files').createSignedUrl(b.dataset.homeworkFile,120));
  window.open(signed.signedUrl,'_blank','noopener,noreferrer');
 }));
 section.querySelectorAll('form').forEach(f=>f.onsubmit=run(async e=>{
  const v=formData(e);
  if(admin){
   check(await db.from('homework_submissions').update({marks:Number(v.marks),feedback:v.feedback}).eq('resource_id',f.dataset.resource).eq('student_id',f.dataset.student));
  }else{
   const answer=String(v.answer||'').trim(),file=f.querySelector('[name="homework_file"]').files?.[0];
   if(!answer&&!file)throw Error('Write an answer or attach a file');
   let path=null;
   if(file){
    if(file.size>10485760||!['application/pdf','image/jpeg','image/png'].includes(file.type))throw Error('Only PDF, JPG or PNG under 10 MB');
    path=Number(f.dataset.resource)+'/'+profile.id+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,65);
    check(await db.storage.from('homework-files').upload(path,file,{upsert:false,contentType:file.type}));
   }
   check(await db.from('homework_submissions').insert({resource_id:Number(f.dataset.resource),answer:answer||'See attached file',file_path:path}));
  }
  await page('Homework');
 }));
}
async function page(k){const el=document.querySelector('#content');const admin=profile.role==='admin';if(k==='Mission Hub'&&!admin)return window.MBEHub(el,{db,check,esc,subjects,go:section=>window.__mbeNavigate(section),run});if(k==='Dashboard')return overview(el,admin);if(k==='Progress'&&!admin)return progress(el);if(['Exams','Results','Doubts'].includes(k))return extra(k,el,admin);if(k==='Students'){
 let rows=check(await db.from('profiles').select('*').eq('role','student').order('name'));
 const pending=rows.filter(row=>!row.approved).length;
 el.innerHTML=`<div class="section-heading"><div><h2>Student approvals</h2><p class="muted">${pending} awaiting approval or reinstatement</p></div><button type="button" id="student-refresh" class="button-quiet">↻ Refresh list</button></div>
 <section class="form-grid"><label>Find a student<input type="search" id="student-search" placeholder="Name or username"></label>
 <label>Access status<select id="student-status"><option value="waiting">Pending approval</option><option value="">All students</option><option value="approved">Approved</option></select></label></section>
 <p class="muted caption" id="student-list-hint">Only successfully registered students appear here. New accounts require admin approval.</p><div class="student-list"></div><section id="orphan-student-accounts"><div class="section-heading"><div><h3>Missing student profiles</h3><p class="muted">Accounts without a profile cannot appear in Pending.</p></div><button type="button" id="orphan-refresh" class="button-quiet">Check accounts</button></div><div id="orphan-list"><p class="muted caption">Admin-only recovery for accounts that were created without a student profile.</p></div></section>`;
 const search=el.querySelector('#student-search'),status=el.querySelector('#student-status'),list=el.querySelector('.student-list'),refreshButton=el.querySelector('#student-refresh');
 const render=()=>{
   const query=search.value.trim().toLowerCase();
   const visible=rows.filter(row=>[row.name,row.username].some(value=>String(value??'').toLowerCase().includes(query))&&(!status.value||status.value===(row.approved?'approved':'waiting')));
   list.innerHTML=visible.map(row=>`<article class="student-row"><div class="mini-avatar">${esc((row.name||'?').charAt(0))}</div><div class="student-meta"><strong>${esc(row.name)}</strong><small>@${esc(row.username||'legacy')} · ${esc(row.board)} · ${esc(row.medium||'')}</small></div><span class="status-chip ${row.approved?'approved':'waiting'}">${row.approved?'Approved':'Access pending'}</span><button data-id="${esc(row.id)}" data-approved="${!row.approved}" class="${row.approved?'button-quiet':'approve-btn'}">${row.approved?'Suspend':'Approve'}</button></article>`).join('')||'<p class="muted" role="status">No students in this view. Confirm the signup success message, then refresh the list.</p>';
   list.querySelectorAll('button').forEach(button=>button.onclick=run(async()=>{
     const approved=button.dataset.approved==='true';
     button.disabled=true;
     try{
       const updated=check(await db.from('profiles').update({approved}).eq('id',button.dataset.id).select('id,approved').single());
       rows.find(row=>row.id===updated.id).approved=updated.approved;
       el.querySelector('.section-heading p').textContent=rows.filter(row=>!row.approved).length+' awaiting approval or reinstatement';
       render();
     }finally{button.disabled=false}
   }));
 };
 const orphanRefresh=el.querySelector('#orphan-refresh');
 const orphanList=el.querySelector('#orphan-list');
 const recoveryApi=async payload=>{
   const session=check(await db.auth.getSession()).session;
   if(!session?.access_token)throw Error('Admin session expired. Sign in again.');
   const response=await fetch(MBE.url+'/functions/v1/admin-profile-recovery',{
     method:'POST',headers:{'Content-Type':'application/json','apikey':MBE.key,'Authorization':'Bearer '+session.access_token},
     body:JSON.stringify(payload)
   });
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(data.error||'Account check failed');
   return data;
 };
 const loadOrphans=async()=>{
   orphanRefresh.disabled=true;
   orphanRefresh.textContent='Checking…';
   try{
     const data=await recoveryApi({action:'list'});
     const accounts=data.accounts||[];
     orphanList.innerHTML=accounts.length?
       '<p class="muted caption">'+accounts.length+' Auth account(s) without profiles. Only recover accounts you recognize.</p>'+
       accounts.map(a=>'<article class="orphan-account"><strong>'+esc(a.email||'No email')+'</strong><small class="muted"> · '+esc(a.created_at)+'</small><form data-orphan-id="'+esc(a.id)+'"><label>Student full name<input name="name" required minlength="2" maxlength="90" placeholder="Enter student name"></label><div class="form-grid"><label>Board<select name="board">'+options(['CBSE','HBSE'])+'</select></label><label>Medium<select name="medium">'+options(['Hindi','English','Bilingual'])+'</select></label></div><button type="submit">Create pending profile (not approved)</button></form></article>').join(''):
       '<p class="muted" role="status">No accounts missing profiles. If a student is absent, check whether registration succeeded.</p>';
     orphanList.querySelectorAll('form[data-orphan-id]').forEach(form=>form.onsubmit=run(async e=>{
       const values=Object.fromEntries(new FormData(e.target));
       await recoveryApi({action:'recover',user_id:form.dataset.orphanId,...values});
       await page('Students');
       msg('Student profile created as Pending. Review and approve separately.');
     }));
   }finally{orphanRefresh.disabled=false;orphanRefresh.textContent='Check accounts'}
 };
 orphanRefresh.onclick=run(loadOrphans);
 search.oninput=render;
 status.onchange=render;
 refreshButton.onclick=run(async()=>{
   refreshButton.disabled=true;
   refreshButton.textContent='Refreshing…';
   try{
     rows=check(await db.from('profiles').select('*').eq('role','student').order('name'));
     el.querySelector('.section-heading p').textContent=rows.filter(row=>!row.approved).length+' awaiting approval or reinstatement';
     el.querySelector('#student-list-hint').textContent='List updated. Only successfully registered accounts appear here.';
     render();
   }finally{refreshButton.disabled=false;refreshButton.textContent='↻ Refresh list'}
 });
 render();
 return
}if(k==='Subjects'){el.innerHTML=`<section><h2>Subjects</h2>${subjects.map(s=>`<p>${esc(s.name)}</p>`).join('')}<form><input name="name" required placeholder="New subject"><button>Add</button></form></section>`;el.querySelector('form').onsubmit=run(async e=>{check(await db.from('subjects').insert(Object.fromEntries(new FormData(e.target))));subjects=check(await db.from('subjects').select('*'));await page(k)});return}if(k==='Add resource'){el.innerHTML=`<section><h2>Add resource</h2><form><label>Title<input name="title" required></label><label>Subject<select name="subject_id">${subjects.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label>Category<select name="kind">${options(kinds)}</select></label><label>Chapter<input name="chapter" required></label><label>Board<select name="board">${options(['Both','CBSE','HBSE'])}</select></label><label>Medium<select name="medium">${options(['Hindi','English','Bilingual'])}</select></label><label>HTTPS link<input name="url" type="url"></label><label>Text<textarea name="body"></textarea></label><button>Save draft</button></form></section>`;el.querySelector('form').onsubmit=run(async e=>{const f=Object.fromEntries(new FormData(e.target));if(f.url&&!f.url.startsWith('https://'))throw Error('Use an HTTPS link');check(await db.from('resources').insert(f));await page(f.kind)});return}const rows=check(await db.from('resources').select('*').eq('kind',k).order('id'));el.innerHTML=`<h2>${esc(k)}</h2><div class="grid">${rows.map(r=>`<article><small>${esc(subjects.find(s=>s.id===r.subject_id)?.name)} · ${esc(r.chapter)} · ${esc(r.medium)}</small><h3>${esc(r.title)}</h3><p>${esc(r.body)}</p>${r.url?.startsWith('https://')?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open resource</a>`:''}${admin?`<p><button data-id="${r.id}" data-pub="${!r.published}">${r.published?'Unpublish':'Publish'}</button></p>`:''}</article>`).join('')||'<p>No resources yet.</p>'}</div>`;el.querySelectorAll('button').forEach(b=>b.onclick=run(async()=>{check(await db.from('resources').update({published:b.dataset.pub==='true'}).eq('id',b.dataset.id));await page(k)}));if(k==='Homework')await homework(el,admin,rows)}

const field=(label,name,type='text')=>`<label>${label}<input name="${name}" type="${type}" required></label>`;
const subjectOptions=()=>subjects.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
const dateText=x=>new Date(x).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});
const formData=e=>Object.fromEntries(new FormData(e.target));
async function extra(k,el,admin){
 if(k==='Doubts'){
 const rows=check(await db.from('doubts').select('*').order('id',{ascending:false}));
 el.innerHTML=`<section><h2>Doubts / शंकाएँ</h2>${admin?'':'<form><label>Question<textarea name="question" required></textarea></label><button>Send doubt</button></form>'}</section>${rows.map(r=>`<article><p>${esc(r.question)}</p><p>${esc(r.reply||'Awaiting reply')}</p>${admin?`<form data-id="${r.id}"><textarea name="reply" required>${esc(r.reply)}</textarea><button>Reply</button></form>`:''}</article>`).join('')}`;
 el.querySelectorAll('form').forEach(f=>f.onsubmit=run(async e=>{const v=formData(e);check(admin?await db.from('doubts').update(v).eq('id',f.dataset.id):await db.from('doubts').insert(v));await extra(k,el,admin)}));return;
 }
 if(k==='Results'){
 const rows=check(await db.from('exam_submissions').select('*,exams(title)').order('exam_id',{ascending:false}));
 const grades=check(await db.from('exam_question_grades').select('*'));
 const released=admin?[]:check(await db.rpc('my_released_answer_keys'));
 const questionList=admin?check(await db.from('exam_questions').select('*')):[];
 const published=rows.filter(r=>r.published);const scores=published.map(r=>Number(r.score)).filter(Number.isFinite);const summary=admin?'':`<div class="grid"><article><small>Published results / प्रकाशित परिणाम</small><h2>${published.length}</h2></article><article><small>Average marks / औसत अंक</small><h2>${scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1):'—'}</h2><small>Raw marks; tests may have different totals.</small></article></div>`;el.innerHTML='<h2>Results / परिणाम</h2>'+summary+ (rows.map(r=>`<article><h3>${esc(r.exams?.title)}</h3><p>Marks: ${esc(r.score)} · MCQ auto-marked: ${esc(r.mcq_score??0)} · ${esc(r.feedback)}</p>${!admin?grades.filter(g=>g.exam_id===r.exam_id&&g.student_id===r.student_id).map(g=>'<p>Q'+esc(g.question_id)+': '+esc(g.marks)+' marks · '+esc(g.feedback)+'</p>').join('')+released.filter(k=>k.exam_id===r.exam_id).map(k=>'<p>Answer key / उत्तर: '+esc(k.prompt)+' — '+esc(k.answer)+'</p>').join(''):''}${admin?`<p>Student: ${esc(r.student_id)}</p><pre>${esc(JSON.stringify(r.answers,null,2))}</pre>${r.answers?._file?'<button type="button" data-sheet="'+esc(r.answers._file)+'">View private answer sheet</button>':''}${questionList.filter(q=>q.exam_id===r.exam_id&&!q.choices.length).map(q=>{const g=grades.find(v=>v.exam_id===r.exam_id&&v.student_id===r.student_id&&v.question_id===q.id);return '<form data-grade="1" data-exam="'+r.exam_id+'" data-student="'+esc(r.student_id)+'" data-question="'+q.id+'"><p>'+esc(q.prompt)+' (max '+esc(q.marks)+')</p><p>Student response: '+esc(r.answers?.[q.id]||'Not answered')+'</p><label>Marks<input name="marks" type="number" min="0" max="'+esc(q.marks)+'" step="0.5" value="'+esc(g?.marks??'')+'" required></label><label>Question feedback<textarea name="feedback">'+esc(g?.feedback??'')+'</textarea></label><button>Save question marks</button></form>'}).join('')}<form data-exam="${r.exam_id}" data-student="${r.student_id}"><p>Total marks: ${esc(r.score)} (MCQ: ${esc(r.mcq_score??0)})</p><label>Feedback<textarea name="feedback">${esc(r.feedback)}</textarea></label><button>Publish result</button></form>`:''}</article>`).join('')||'<p>No published results yet.</p>');
 el.querySelectorAll('form').forEach(f=>f.onsubmit=run(async e=>{
 const examId=Number(f.dataset.exam),studentId=f.dataset.student,v=formData(e);
 if(f.dataset.grade){
 check(await db.from('exam_question_grades').upsert({exam_id:examId,student_id:studentId,question_id:Number(f.dataset.question),marks:Number(v.marks),feedback:v.feedback},{onConflict:'exam_id,student_id,question_id'}));
 }else{
 const required=questionList.filter(q=>Number(q.exam_id)===examId&&!q.choices.length);
 const latestGrades=check(await db.from('exam_question_grades').select('question_id').eq('exam_id',examId).eq('student_id',studentId));
 if(required.some(q=>!latestGrades.some(g=>Number(g.question_id)===Number(q.id))))throw Error('Grade all subjective questions before publishing');
 check(await db.from('exam_submissions').update({feedback:v.feedback,published:true}).eq('exam_id',examId).eq('student_id',studentId));
 }
 await extra(k,el,admin);
 }));
 el.querySelectorAll('[data-sheet]').forEach(b=>b.onclick=run(async()=>{const url=check(await db.storage.from('exam-answer-sheets').createSignedUrl(b.dataset.sheet,120)).signedUrl;window.open(url,'_blank','noopener,noreferrer')}));
 return;
 }
 const rows=check(await db.from('exams').select('*').order('starts'));
 el.innerHTML=`<section><h2>Scheduled Tests / परीक्षाएँ</h2>${admin?`<form id="newexam">${field('Test title','title')}<label>Subject<select name="subject_id">${subjectOptions()}</select></label>${field('Chapter','chapter')}<label>Board<select name="board">${options(['Both','CBSE','HBSE'])}</select></label>${field('Start (IST)','starts','datetime-local')}${field('End (IST)','ends','datetime-local')}<button>Save draft</button></form>`:''}</section>${rows.map(r=>`<article><h3>${esc(r.title)}</h3><p>${esc(r.chapter)} · ${esc(r.board)} · ${dateText(r.starts)} – ${dateText(r.ends)} IST</p>${admin?`<p>${r.approved?'Published':'Draft'}</p><button data-action="questions" data-id="${r.id}">Questions</button><button data-action="publish" data-id="${r.id}">${r.approved?'Unpublish':'Approve & publish'}</button><button data-action="keys" data-id="${r.id}" ${r.approved&&Date.now()>=Date.parse(r.ends)?'':'disabled'}>${r.key_released?'Hide answer key':'Release answer key'}</button>`:`<button data-action="attempt" data-id="${r.id}" ${Date.now()<Date.parse(r.starts)||Date.now()>=Date.parse(r.ends)?'disabled':''}>Start test</button>`}</article>`).join('')||'<p>No scheduled tests.</p>'}`;
 const f=el.querySelector('#newexam');if(f)f.onsubmit=run(async e=>{const v=formData(e);v.starts=new Date(v.starts+'+05:30').toISOString();v.ends=new Date(v.ends+'+05:30').toISOString();if(Date.parse(v.ends)<=Date.parse(v.starts))throw Error('End time must be after start time');check(await db.from('exams').insert(v));await extra(k,el,admin)});
 el.querySelectorAll('[data-action]').forEach(b=>b.onclick=run(async()=>{const r=rows.find(x=>x.id===Number(b.dataset.id));if(b.dataset.action==='keys'){check(await db.from('exams').update({key_released:!r.key_released}).eq('id',r.id));await extra(k,el,admin)}else if(b.dataset.action==='publish'){if(!r.approved){const q=check(await db.from('exam_questions').select('id,choices').eq('exam_id',r.id));const keys=check(await db.from('exam_keys').select('question_id'));if(!q.length||q.some(x=>x.choices.length&&!keys.some(y=>y.question_id===x.id)))throw Error('Add questions and answer keys before approval');}check(await db.from('exams').update({approved:!r.approved}).eq('id',r.id));await extra(k,el,admin)}else await examPage(r,el,admin)}));
}
async function examPage(r,el,admin){const qs=check(await db.from('exam_questions').select('*').eq('exam_id',r.id).order('id'));el.innerHTML=`<section><button id="back">Back</button><h2>${esc(r.title)}</h2><p>Total: ${qs.reduce((a,b)=>a+Number(b.marks),0)} marks</p>${admin?`<ol>${qs.map(q=>`<li>${esc(q.prompt)} (${q.marks})</li>`).join('')}</ol>${r.approved?'<p>Unpublish before adding questions.</p>':`<form id="generate"><h3>Generate from existing questions / प्रश्न चुनें</h3><label>MCQ count<input name="mcq" type="number" min="0" max="100" value="0" required></label><label>Subjective count<input name="subjective" type="number" min="0" max="100" value="0" required></label><button>Generate questions</button></form><form id="addq"><label>Question (Hindi / English)<textarea name="prompt" required></textarea></label><label>MCQ options, one per line (leave blank for subjective)<textarea name="choices"></textarea></label><label>Correct option, exact text (MCQ)<input name="answer"></label>${field('Marks','marks','number')}<button>Add question</button></form>`}`:`<form id="attempt">${qs.map(q=>`<article><h3>${esc(q.prompt)} (${q.marks})</h3>${q.choices.length?q.choices.map(c=>`<label><input class="radio" type="radio" name="${q.id}" value="${esc(c)}"> ${esc(c)}</label>`).join(''):`<textarea name="${q.id}" placeholder="Write your answer"></textarea>`}</article>`).join('')}<label>Answer sheet (optional PDF, JPG or PNG; maximum 10 MB)<input type="file" id="answer-sheet" accept="application/pdf,image/jpeg,image/png"></label><p id="file-status">Optional: upload early, before the test closes.</p><button ${qs.length?'':'disabled'}>Submit test</button></form>`}</section>`;
 el.querySelector('#back').onclick=run(()=>extra('Exams',el,admin));const g=el.querySelector('#generate');if(g)g.onsubmit=run(async e=>{
 const v=formData(e),mcq=Number(v.mcq),subjective=Number(v.subjective);
 if(!Number.isInteger(mcq)||!Number.isInteger(subjective)||mcq<0||subjective<0||mcq>100||subjective>100)throw Error('Enter valid counts');
 if(mcq+subjective===0)throw Error('Select at least one question');
 const b=g.querySelector('button');b.disabled=true;
 try{const n=check(await db.rpc('generate_exam_questions_atomic',{p_exam_id:r.id,p_mcq:mcq,p_subjective:subjective}));msg(n+' questions generated');await examPage(r,el,admin)}finally{b.disabled=false}
});const a=el.querySelector('#addq');if(a)a.onsubmit=run(async e=>{const v=formData(e);const choices=v.choices.split('\n').map(x=>x.trim()).filter(Boolean);if(!v.prompt.trim())throw Error('Question cannot be blank');if(!Number.isFinite(Number(v.marks))||Number(v.marks)<=0)throw Error('Marks must be positive');if(choices.length&&(choices.length<2||new Set(choices).size!==choices.length))throw Error('Provide at least two distinct options');if(choices.length&&!choices.includes(v.answer.trim()))throw Error('Correct answer must match an option');const q=check(await db.from('exam_questions').insert({exam_id:r.id,prompt:v.prompt,choices,marks:Number(v.marks)}).select().single());if(choices.length)check(await db.from('exam_keys').insert({question_id:q.id,answer:v.answer.trim()}));await examPage(r,el,admin)});
 const f=el.querySelector('#attempt');if(f&&qs.length){const clock=document.createElement('p');clock.setAttribute('role','status');f.before(clock);let busy=false,automatic=false,uploadPromise=Promise.resolve(),filePath=null;const deadline=Date.parse(r.ends);const fileInput=f.querySelector('#answer-sheet');fileInput.onchange=()=>{const file=fileInput.files?.[0];if(!file)return;if(file.size>10485760||!['application/pdf','image/jpeg','image/png'].includes(file.type)){msg('Answer sheet must be PDF, JPG or PNG under 10 MB');fileInput.value='';return}const path=r.id+'/'+profile.id+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,70);f.querySelector('#file-status').textContent='Uploading answer sheet...';uploadPromise=(async()=>{check(await db.storage.from('exam-answer-sheets').upload(path,file,{upsert:false,contentType:file.type}));filePath=path;f.querySelector('#file-status').textContent='Answer sheet uploaded privately.'})().catch(err=>{filePath=null;f.querySelector('#file-status').textContent='Upload failed: '+err.message;throw err})};const submit=async()=>{if(busy||!f.isConnected)return;busy=true;const button=f.querySelector('button');button.disabled=true;try{await uploadPromise;const answers=Object.fromEntries(new FormData(f));if(filePath)answers._file=filePath;check(await db.from('exam_submissions').insert({exam_id:r.id,student_id:profile.id,answers}));clearInterval(timer);el.innerHTML='<section><h2>Submitted</h2><p>Result will appear after admin approval.</p></section>'}catch(err){if(err.code==='23505'){clearInterval(timer);el.innerHTML='<section><h2>Already submitted</h2><p>Only one submission is allowed.</p></section>';return}msg(err.message);busy=false;button.disabled=Date.now()>=deadline}};f.onsubmit=e=>{e.preventDefault();submit()};const tick=()=>{if(!f.isConnected){clearInterval(timer);return}const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));clock.textContent='Time remaining: '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left<=5&&!automatic&&left>0){automatic=true;submit()}if(left===0){clearInterval(timer);f.querySelector('button').disabled=true;clock.textContent='Test closed. If submission failed, contact your admin.'}};const timer=setInterval(tick,250);tick()}}
boot().catch(err=>{login();msg(err.message)});

function renderStudyPlanner(resources,performance){
 const math=[ 'Real Numbers','Polynomials','Pair of Linear Equations','Quadratic Equations','Arithmetic Progressions','Triangles','Coordinate Geometry','Introduction to Trigonometry','Applications of Trigonometry','Circles','Areas Related to Circles','Surface Areas and Volumes','Statistics','Probability'];
 const science=['Chemical Reactions and Equations','Acids, Bases and Salts','Metals and Non-metals','Carbon and its Compounds','Life Processes','Control and Coordination','How do Organisms Reproduce?','Heredity','Light – Reflection and Refraction','Human Eye and the Colourful World','Electricity','Magnetic Effects of Electric Current','Our Environment'];
 const findSubject=(pattern,index)=>subjects.find(x=>pattern.test(x.name))||subjects[index];
 const m=findSubject(/math|गणित/i,0),sc=findSubject(/science|विज्ञान/i,1);
 const chapters=(subject,fallback)=>{const arr=[...new Set(resources.filter(r=>r.subject_id===subject?.id&&r.chapter).map(r=>r.chapter.trim()).filter(Boolean))];return arr.length?arr:fallback};
 const maths=chapters(m,math),sci=chapters(sc,science);
 const weak=new Map(performance.map(p=>[String(p.subject_id)+'|'+p.chapter,Number(p.avg_percent)]));
 const priority=(subject,all)=>{const bad=all.filter(c=>weak.get(String(subject?.id)+'|'+c)<60);return bad.length?bad:all};
 const weakM=priority(m,maths),weakS=priority(sc,sci);
 const base=Date.parse('2026-12-01T12:00:00+05:30');
 const rows=Array.from({length:75},(_,i)=>{
 const phase=i<45?'Learn / पाठ पढ़ें':i<60?'Revise / दोहराएँ':'Practice test / अभ्यास पेपर';
 const listM=i<45?maths:weakM,listS=i<45?sci:weakS,offset=i<45?Math.floor(i/3):i-45;
 const ml=listM[offset%listM.length],sl=listS[offset%listS.length];
 const date=new Date(base+i*86400000).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
 return '<tr><td>'+Number(i+1)+' · '+esc(date)+'</td><td>'+esc(phase)+'</td><td>'+esc(ml)+'</td><td>'+esc(sl)+'</td></tr>';
 });
 return '<details><summary><strong>75-day board study plan / 75 दिन की योजना</strong></summary>'+
 '<p>1 Dec 2026 – 13 Feb 2027 · 2 hours/day: 60 min Maths + 60 min Science. Days 1–45: chapters, 46–60: revision, 61–75: practice tests. Targets use published resource chapters when available; fallback chapter names should be checked against your board syllabus.</p>'+
 '<div style="overflow-x:auto"><table><thead><tr><th>Day</th><th>Phase</th><th>Maths (60m)</th><th>Science (60m)</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div></details>';
}

async function progress(el){
 const [resources,completed,homework,results]=await Promise.all(['resources','completions','homework_submissions','exam_submissions'].map(async t=>check(await db.from(t).select('*'))));
 const performance=check(await db.rpc('my_chapter_performance'));
 const done=new Set(completed.map(x=>x.resource_id));
 const submitted=new Set(homework.map(x=>x.resource_id));
 const groups=new Map();
 for(const r of resources){const key=JSON.stringify([r.subject_id,r.chapter]);if(!groups.has(key))groups.set(key,{subject:r.subject_id,chapter:r.chapter,rows:[]});groups.get(key).rows.push(r)}
 const isDone=r=>r.kind==='Homework'?submitted.has(r.id):done.has(r.id);
 const study=resources.filter(r=>['Lecture','Notes','Question Bank','Board Paper','Homework'].includes(r.kind));
 const pct=rs=>rs.length?Math.round(100*rs.filter(isDone).length/rs.length):0;
 el.innerHTML='<h2>Study progress / अध्ययन प्रगति</h2><div class="grid">'+subjects.map(s=>'<article><h3>'+esc(s.name)+'</h3><p>'+pct(study.filter(r=>r.subject_id===s.id))+'% completed</p></article>').join('')+'</div><section><h3>Chapter progress</h3>'+[...groups.values()].map(g=>{const rs=g.rows.filter(r=>study.includes(r));return rs.length?'<p>'+esc(subjects.find(s=>s.id===g.subject)?.name)+' · '+esc(g.chapter)+': '+pct(rs)+'% — '+rs.filter(isDone).length+'/'+rs.length+'</p>':''}).join('')+'<h3>Homework</h3><p>Submitted: '+homework.length+' · Checked: '+homework.filter(x=>x.marks!==null).length+'</p><h3>Published test results</h3><p>'+results.filter(x=>x.published).length+' tests</p><h3>Daily study targets</h3>'+study.filter(r=>!isDone(r)).slice(0,3).map(r=>'<p>'+esc(r.title)+' — '+esc(r.chapter)+'</p>').join('')+'<h3>Mark study resources complete</h3>'+study.filter(r=>r.kind!=='Homework').map(r=>'<p>'+esc(r.title)+' <button data-progress="'+r.id+'" '+(done.has(r.id)?'disabled':'')+'>'+(done.has(r.id)?'Completed':'Mark complete')+'</button></p>').join('')+'</section>';
 const perf=document.createElement('section');
 perf.innerHTML='<h3>Chapter performance / कमजोर अध्याय</h3>'+(performance.length?performance.map(p=>'<p>'+esc(subjects.find(x=>x.id===p.subject_id)?.name)+' · '+esc(p.chapter)+': '+esc(p.avg_percent)+'% average over '+esc(p.tests)+' test(s) — '+(Number(p.avg_percent)<60?'Needs revision / दोहराएँ':Number(p.avg_percent)<80?'Keep practicing / अभ्यास करें':'Good progress / अच्छा')+'</p>').join(''):'<p>Published test results available hone par weak chapters yahan show honge.</p>');
 el.append(perf);
 const plan=document.createElement('section');plan.innerHTML=renderStudyPlanner(resources,performance);el.append(plan);
 
 el.querySelectorAll('[data-progress]').forEach(b=>b.onclick=run(async()=>{check(await db.from('completions').insert({resource_id:Number(b.dataset.progress)}));await progress(el)}));
}
