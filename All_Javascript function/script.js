// Single-file module scope --------------------------------------------------
const $ = (id)=>document.getElementById(id);

// DOM & Events
$('btn-add').onclick = ()=>{
  const el = document.createElement('div');
  el.textContent = `Item at ${new Date().toLocaleTimeString()}`;
  el.style.padding = '6px';
  el.style.borderBottom = '1px dashed #ddd';
  $('dom-area').appendChild(el);
};
$('btn-clear').onclick = ()=>{$('dom-area').textContent='';};

// Fetch
$('btn-fetch').onclick = async ()=>{
  const out = $('fetch-result'); out.textContent = 'Fetching...';
  try{
    const r = await fetch('https://api.github.com/zen');
    const text = await r.text();
    out.textContent = text;
  }catch(e){ out.textContent = 'Fetch failed: '+e.message }
};

// Web Worker (created from blob)
$('btn-worker').onclick = ()=>{
  const log = $('worker-log'); log.textContent='starting...';
  const workerCode = `self.onmessage = function(e){
    const n = e.data;
    function isPrime(x){ if(x<2) return false; for(let i=2;i<=Math.sqrt(x);i++) if(x%i===0) return false; return true }
    const found=[]; for(let i=2;i<=n;i++){ if(isPrime(i)) found.push(i); }
    self.postMessage(found.slice(-10));
  }`;
  const blob = new Blob([workerCode],{type:'application/javascript'});
  const w = new Worker(URL.createObjectURL(blob));
  w.onmessage = (m)=>{ log.textContent = 'Last primes up to 20000: '+m.data.join(', '); w.terminate(); };
  w.postMessage(20000);
};

// IndexedDB simple notes
function openDB(){
  return new Promise((res,rej)=>{
    const rq = indexedDB.open('demo-db',1);
    rq.onupgradeneeded = ()=>{ rq.result.createObjectStore('notes',{autoIncrement:true}); };
    rq.onsuccess = ()=>res(rq.result);
    rq.onerror = ()=>rej(rq.error);
  });
}
async function addNote(text){ const db=await openDB(); const tx=db.transaction('notes','readwrite'); tx.objectStore('notes').add({text,ts:Date.now()}); await tx.complete; db.close(); showNotes(); }
async function showNotes(){ const db=await openDB(); const tx=db.transaction('notes','readonly'); const store=tx.objectStore('notes'); const all=[]; store.openCursor().onsuccess = (e)=>{ const c=e.target.result; if(c){ all.push(c.value); c.continue(); } else { $('notes').textContent = all.map(n=>new Date(n.ts).toLocaleString()+': '+n.text).join('\n') } }
}
$('note-input').addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.value.trim()){ addNote(e.target.value.trim()); e.target.value=''; }});
showNotes().catch(()=>{});

// Canvas
const canvas = $('myCanvas'); const ctx = canvas.getContext('2d');
$('btn-draw').onclick = ()=>{
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<30;i++){
    ctx.beginPath();
    ctx.fillStyle = `rgba(${~~(Math.random()*255)},${~~(Math.random()*255)},${~~(Math.random()*255)},0.7)`;
    ctx.arc(Math.random()*canvas.width, Math.random()*canvas.height, Math.random()*40+5, 0, Math.PI*2);
    ctx.fill();
  }
};

// WebAudio
let audioCtx=null;
$('btn-tone').onclick = ()=>{
  if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)();
  const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
  o.type='sine'; o.frequency.value = 440 + Math.random()*880;
  o.connect(g); g.connect(audioCtx.destination); g.gain.value=0.05; o.start();
  setTimeout(()=>{ o.stop(); },300);
};

// WebCrypto
$('btn-crypto').onclick = async ()=>{
  const out = $('crypto-out'); out.textContent='Generating key...';
  const key = await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256'}, true, ['sign','verify']);
  const enc = new TextEncoder().encode('message-to-sign');
  const sig = await crypto.subtle.sign('HMAC', key, enc);
  out.textContent = `Signature (hex): ${Array.from(new Uint8Array(sig)).map(b=>b.toString(16).padStart(2,'0')).join('')}`;
};

// Geolocation & Notifications
$('btn-geo').onclick = ()=>{
  const out = $('geo-out'); out.textContent='Requesting...';
  if(!navigator.geolocation) return out.textContent='No geolocation';
  navigator.geolocation.getCurrentPosition(p=>{ out.textContent = `Lat ${p.coords.latitude.toFixed(4)}, Lon ${p.coords.longitude.toFixed(4)}` }, e=>{ out.textContent = 'Error: '+e.message });
};
$('btn-notify').onclick = async ()=>{
  if(!('Notification' in window)) return alert('No notifications');
  if(Notification.permission==='default') await Notification.requestPermission();
  if(Notification.permission==='granted') new Notification('Hello from JS Showcase', {body:'This is a demo notification'});
};

// WebSocket (public echo)
let ws;
$('btn-ws').onclick = ()=>{
  const log = $('ws-log'); if(ws && ws.readyState===WebSocket.OPEN){ ws.close(); log.textContent+='\nClosed'; ws=null; return }
  log.textContent='Connecting...';
  ws = new WebSocket('wss://echo.websocket.events');
  ws.onopen = ()=>{ log.textContent+='\nOpen'; ws.send('Hello from demo '+new Date().toLocaleTimeString()); };
  ws.onmessage = (m)=>{ log.textContent += '\nReceived: '+m.data };
  ws.onerror = (e)=>{ log.textContent += '\nError'; };
  ws.onclose = ()=>{ log.textContent += '\nClosed'; };
};
$('ws-msg').addEventListener('keydown', e=>{ if(e.key==='Enter' && ws && ws.readyState===WebSocket.OPEN){ ws.send(e.target.value); e.target.value=''; }});

// Service Worker registration via blob (works on localhost/https)
$('btn-sw').onclick = async ()=>{
  const out = $('sw-out'); out.textContent='Registering...';
  if(!('serviceWorker' in navigator)) return out.textContent='No service worker support';
  const code = `self.addEventListener('install', e=>self.skipWaiting()); self.addEventListener('activate', e=>console.log('sw active')); self.addEventListener('fetch', e=>{ if(e.request.url.endsWith('/sw-test')) e.respondWith(new Response('Intercepted by SW at '+new Date().toISOString())); });`;
  try{
    const blob = new Blob([code],{type:'application/javascript'});
    const url = URL.createObjectURL(blob);
    const reg = await navigator.serviceWorker.register(url);
    out.textContent = 'Registered: scope='+reg.scope;
  }catch(err){ out.textContent = 'Register failed: '+err.message }
};

// Proxy demo & misc features
$('btn-proxy').onclick = ()=>{
  const target = {a:1};
  const p = new Proxy(target, {get(t,k){ return Reflect.get(t,k); }, set(t,k,v){ Reflect.set(t,k,v); document.getElementById('misc-out').textContent = `Set ${k}=${v}`; return true }});
  p.foo = 'bar';
  document.getElementById('misc-out').textContent += '\nMap & Set demo: ' + Array.from(new Set([1,2,2,3])).join(', ');
};

// Key shortcuts
window.addEventListener('keydown', e=>{ if(e.key==='k' && (e.ctrlKey||e.metaKey)){ alert('Ctrl/Cmd+K pressed — you requested a shortcut'); } });

// Small graceful message
console.log('All-JavaScript Showcase loaded');