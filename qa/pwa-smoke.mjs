import { chromium } from 'playwright';

const URL = process.env.QA_SITE_URL || 'https://x500334-arch.github.io/mission-board-exam/';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({viewport: {width: 390, height: 844}});
const assert=(ok,message)=>{ if(!ok) throw new Error(message); };
try {
  const response = await page.goto(URL, {waitUntil:'load', timeout:30000});
  assert(response?.ok(), 'Website not available');
  assert(await page.locator('#auth-title').innerText()==='Login','Login UI missing after PWA integration');
  const check=await page.evaluate(async()=>{
    const manifestResponse=await fetch('./manifest.webmanifest',{cache:'no-store'});
    const manifest=await manifestResponse.json();
    const icons=[];
    for(const item of manifest.icons){
      const response=await fetch(item.src,{cache:'no-store'});
      const blob=await response.arrayBuffer();
      const bytes=new DataView(blob);
      icons.push({size:item.sizes,http:response.status,width:bytes.getUint32(16),height:bytes.getUint32(20),png:bytes.getUint32(0)===0x89504e47});
    }
    const registration=await navigator.serviceWorker.ready;
    const scope=registration.scope;
    const cached=await caches.keys();
    return {manifest,icons,scope,cached,secure:window.isSecureContext,button:!!document.querySelector('#install-app')};
  });
  assert(check.secure,'App not served from a secure context');
  assert(check.manifest.display==='standalone','Manifest is not standalone');
  assert(check.manifest.name==='Mission Board Exam','Manifest name incorrect');
  assert(check.icons.length>=2,'Missing PWA icons');
  for(const icon of check.icons){
    const size=Number(icon.size.split('x')[0]);
    assert(icon.http===200 && icon.png && icon.width===size && icon.height===size,'Icon invalid '+JSON.stringify(icon));
  }
  assert(check.scope.endsWith('/mission-board-exam/'),'Service worker scope incorrect '+check.scope);
  assert(check.cached.some(x=>x.startsWith('mbe-app-shell-')),'No shell cache');
  assert(check.button,'Install button absent');
  const cachesContainPrivate=await page.evaluate(async()=>{
    const keys=await caches.keys();
    const urls=(await Promise.all(keys.filter(k=>k.startsWith('mbe-app-shell-')).map(k=>caches.open(k).then(c=>c.keys())))).flat().map(req=>req.url);
    return urls.some(url=>url.includes('supabase.co')||url.includes('/storage/v1/')||url.includes('/rest/v1/'));
  });
  assert(!cachesContainPrivate,'Private/auth data entered shell cache');
  console.log('PASS PWA: manifest, standalone display, 192/512 PNGs, service worker, scoped static shell, no Supabase caching');
  console.log('PWA_QA_SUMMARY '+JSON.stringify({passed:true,scope:check.scope,icons:check.icons,cacheNames:check.cached}));
}finally{
  await page.close();
  await browser.close();
}
