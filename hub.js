/* Mission Board Exam study hub: S100-style mobile-first discovery, using real published resources only. */
window.MBEHub = async function MBEHub(el, deps) {
  const {db,check,esc,subjects,go,run} = deps;
  const [resources,completions] = await Promise.all([
    db.from('resources').select('*').order('id').then(check),
    db.from('completions').select('*').then(check)
  ]);
  const studyKinds = ['Lecture','Notes','Question Bank','Board Paper','Homework','Study Plan'];
  const items = resources.filter(r => studyKinds.includes(r.kind) && r.published);
  const done = new Set(completions.map(r => Number(r.resource_id)));
  const total = items.filter(r=>r.kind!=='Homework').length;
  const complete = items.filter(r=>r.kind!=='Homework' && done.has(Number(r.id))).length;
  const pct = total ? Math.round(100 * complete / total) : 0;
  const categories = [{value:'all',label:'All'},{value:'Lecture',label:'Lectures'},{value:'Notes',label:'Notes'},{value:'Question Bank',label:'Practice'},{value:'Board Paper',label:'Board papers'},{value:'Homework',label:'Homework'}];
  el.innerHTML = `
    <div class="hub-top">
      <span class="eyebrow">YOUR MISSION HUB</span>
      <h2>Build your board exam comeback.</h2>
      <p>Find chapters, pick resources, and track completed study tasks.</p>
      <div class="hub-progress-head"><strong>Learning progress</strong><span>${complete} / ${total} tasks</span></div>
      <div class="hub-progress-track"><span style="width:${pct}%"></span></div>
    </div>
    <section class="hub-panel">
      <div class="hub-section-title"><h3>Explore chapters</h3><span>${items.length} published resources</span></div>
      <label for="hub-search">Search topics, chapters or resources</label>
      <input id="hub-search" type="search" autocomplete="off" placeholder="e.g. Trigonometry, Chemical Reactions">
      <div class="hub-filter">
        <label for="hub-subject">Subject</label>
        <select id="hub-subject"><option value="all">All subjects</option>${subjects.map(s=>`<option value="${Number(s.id)}">${esc(s.name)}</option>`).join('')}</select>
      </div>
      <div class="hub-chips" role="group" aria-label="Resource type">${categories.map(c=>`<button type="button" class="hub-chip" data-kind="${esc(c.value)}" aria-pressed="${c.value==='all'}">${esc(c.label)}</button>`).join('')}</div>
      <div id="hub-list" class="hub-list"></div>
    </section>
    <section class="hub-panel">
      <div class="hub-section-title"><h3>Your next steps</h3><span>Study tools</span></div>
      <div class="hub-shortcuts">
        <button data-hub-page="Progress" type="button"><span>◉</span><strong>Daily targets</strong><small>Track chapter goals</small></button>
        <button data-hub-page="Exams" type="button"><span>◷</span><strong>Practice tests</strong><small>Attempt scheduled tests</small></button>
        <button data-hub-page="Results" type="button"><span>▤</span><strong>My results</strong><small>Review published marks</small></button>
        <button data-hub-page="Progress" type="button"><span>▥</span><strong>75-day plan</strong><small>Open roadmap</small></button>
      </div>
    </section>
    <section class="hub-panel focus-panel">
      <div><span class="eyebrow">FOCUS SESSION</span><h3>25-minute study timer</h3><p class="muted">A simple timer. Study activity is not automatically recorded.</p></div>
      <div class="focus-clock" id="hub-clock" role="timer" aria-live="off">25:00</div>
      <div class="button-row"><button type="button" id="hub-timer-toggle">Start focus</button><button type="button" id="hub-timer-reset" class="button-quiet">Reset</button></div>
    </section>
  `;
  let selectedKind='all';
  const search=el.querySelector('#hub-search');
  const subject=el.querySelector('#hub-subject');
  const list=el.querySelector('#hub-list');
  const render=()=>{
    const keyword=search.value.trim().toLowerCase();
    const filtered=items.filter(r=>(selectedKind==='all'||r.kind===selectedKind)&&
      (subject.value==='all'||Number(r.subject_id)===Number(subject.value))&&
      [r.title,r.chapter,r.kind,r.body].some(v=>String(v||'').toLowerCase().includes(keyword)));
    list.innerHTML=filtered.length?filtered.slice(0,80).map(r=>{
      const name=subjects.find(s=>Number(s.id)===Number(r.subject_id))?.name||'Study';
      return `<article class="hub-resource"><div><span class="hub-resource-tag">${esc(name)} · ${esc(r.kind)}</span><h4>${esc(r.title)}</h4><p>${esc(r.chapter)}</p></div><button type="button" data-hub-resource="${esc(r.kind)}" aria-label="Open ${esc(r.kind)}">Open ↗</button></article>`;
    }).join(''):'<p class="hub-empty">No published resources match this search. Try another chapter or filter.</p>';
    list.querySelectorAll('[data-hub-resource]').forEach(b=>b.onclick=()=>go(b.dataset.hubResource));
  };
  el.querySelectorAll('.hub-chip').forEach(b=>b.onclick=()=>{
    selectedKind=b.dataset.kind;
    el.querySelectorAll('.hub-chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    render();
  });
  el.querySelectorAll('[data-hub-page]').forEach(b=>b.onclick=()=>go(b.dataset.hubPage));
  search.addEventListener('input',render);
  subject.addEventListener('change',render);
  render();
  let seconds=25*60;
  let running=false;
  let interval;
  const clock=el.querySelector('#hub-clock'),toggle=el.querySelector('#hub-timer-toggle');
  const draw=()=>{clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};
  const stop=()=>{running=false;clearInterval(interval);toggle.textContent='Resume focus'};
  toggle.onclick=()=>{
    if(running){stop();return;}
    if(seconds===0)seconds=25*60;
    running=true;toggle.textContent='Pause focus';
    interval=setInterval(()=>{
      if(!el.isConnected){clearInterval(interval);return;}
      seconds=Math.max(0,seconds-1);
      draw();
      if(seconds===0){stop();toggle.textContent='Start focus';}
    },1000);
  };
  el.querySelector('#hub-timer-reset').onclick=()=>{stop();seconds=25*60;draw();toggle.textContent='Start focus'};
};
