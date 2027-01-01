// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 The OpenStatera Authors
/** The approval page: one file, no external resources. Everything from agents is inserted as text, never as HTML. */
export const PAGE_CSS = `
:root{color-scheme:light dark;--bg:#f6f7f6;--card:#fff;--ink:#17211c;--dim:#59665f;--line:#d9dfdb;--go:#0b6b45;--stop:#a32020;--code:#eef1ef}
@media(prefers-color-scheme:dark){:root{--bg:#121715;--card:#1b2220;--ink:#e7ece9;--dim:#a0ada6;--line:#323c38;--go:#2f9d6d;--stop:#e07070;--code:#111614}}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:36px 0 10px}p{margin:0 0 12px}
.dim{color:var(--dim);font-size:14px}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin:0 0 12px}
.what{font-weight:600;overflow-wrap:anywhere}
pre{background:var(--code);border-radius:6px;padding:12px;margin:10px 0;max-height:340px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 ui-monospace,Consolas,monospace}
button{font:inherit;padding:8px 16px;border-radius:7px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
button.go{background:var(--go);border-color:var(--go);color:#fff}button.stop{color:var(--stop);border-color:var(--stop)}
button:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid var(--go);outline-offset:2px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.between{justify-content:space-between}
input[type=password]{font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:7px;background:var(--card);color:var(--ink);width:min(320px,100%)}
label.tool{display:flex;gap:10px;padding:5px 0;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:600}
.err{color:var(--stop);min-height:1.5em}table{width:100%;border-collapse:collapse;font-size:14px}td{padding:6px 8px 6px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}
`;
export const PAGE_JS = `
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const btn=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await fn()}catch(e){$('err').textContent=e.message}b.disabled=false;await load()});return b};
async function api(path,data){
  const r=await fetch(path,data===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  const j=await r.json();if(!r.ok){const e=new Error(j.error);e.status=r.status;throw e}return j}
const words={allowed:'Allowed',denied:'Denied','pending-delegate':'Waiting for another agent',approved:'Approved, not run yet',rejected:'Rejected',executing:'Running',executed:'Done',failed:'Failed',expired:'Expired'};
const time=t=>new Date(t).toLocaleString();
let last='';
function show(s){
  const key=JSON.stringify(s);if(key===last)return;last=key;
  document.title=(s.pending.length?'('+s.pending.length+') ':'')+'OpenStatera approvals';
  const names=Object.fromEntries(s.servers.map(x=>[x.id,x.name])),who=Object.fromEntries(s.agents.map(x=>[x.id,x.name]));
  $('pending').replaceChildren(...s.pending.map(q=>{const c=el('div','card');
    c.append(el('div','what',(who[q.agent]||q.agent)+' wants to run '+q.tool+' on '+(names[q.server]||q.server)));
    c.append(el('div','dim',time(q.createdAt)+(q.reason?' · Reason given by the agent: '+q.reason:'')));
    c.append(el('div','dim','Why you are asked: '+q.why));
    c.append(el('pre','',JSON.stringify(q.args,null,2)));
    const r=el('div','row');r.append(btn('Approve once','go',()=>api('/api/decide',{id:q.id,approve:true})),btn('Reject','stop',()=>api('/api/decide',{id:q.id,approve:false})));
    c.append(r);return c}));
  $('none').hidden=s.pending.length>0;
  const open=new Set([...document.querySelectorAll('details[open]')].map(d=>d.dataset.id));
  $('servers').replaceChildren(...s.servers.map(x=>{const d=el('details','card');d.dataset.id=x.id;d.open=open.has(x.id);
    const asks=x.tools.filter(t=>t.ask).length;d.append(el('summary','',x.name+' – asks for '+asks+' of '+x.tools.length+' tools'));
    for(const t of x.tools){const l=el('label','tool');const i=el('input');i.type='checkbox';i.checked=t.ask;
      i.addEventListener('change',async()=>{try{await api('/api/tool',{server:x.id,tool:t.name,ask:i.checked})}catch(e){$('err').textContent=e.message}await load()});
      l.append(i,el('span','',t.name));d.append(l)}return d}));
  $('agents').replaceChildren(...s.agents.map(a=>{const r=el('div','card row between');r.append(el('span','',a.name+(a.untrusted?' – has read untrusted content, its actions ask you':'')));
    r.append(a.active?btn('Stop this agent','stop',()=>api('/api/stop',{agent:a.id})):el('span','dim','Stopped: every call now asks you. Run protect again to resume.'));return r}));
  const tb=el('tbody');for(const q of s.recent){const tr=el('tr');tr.append(el('td','',time(q.at)),el('td','',q.tool+' ('+(names[q.server]||q.server)+')'),el('td','',words[q.status]||q.status));tb.append(tr)}
  $('recent').replaceChildren(tb);
  $('log').textContent=s.log.ok?'Log intact, '+s.log.entries+' entries.':'Warning: the log was changed at entry '+(s.log.brokenAt+1)+'.';
}
async function load(){
  try{const s=await api('/api/state');$('login').hidden=true;$('app').hidden=false;show(s);$('lost').hidden=true}
  catch(e){if(e.status===401){$('login').hidden=false;$('app').hidden=true}else $('lost').hidden=false}}
$('form').addEventListener('submit',async e=>{e.preventDefault();$('loginerr').textContent='';
  try{await api('/api/login',{passcode:$('pass').value});$('pass').value='';last='';await load()}catch(x){$('loginerr').textContent=x.message}});
$('out').addEventListener('click',async()=>{await api('/api/logout',{});await load()});
load();setInterval(load,2000);
`;
export const PAGE_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>OpenStatera approvals</title><style>${PAGE_CSS}</style></head><body><main>
<section id="login" hidden><h1>OpenStatera approvals</h1>
<p>Enter your approval passcode. Never give it to an AI agent.</p>
<form id="form" class="row"><input id="pass" type="password" aria-label="Approval passcode" autocomplete="off" required autofocus><button class="go">Sign in</button></form>
<p id="loginerr" class="err" role="alert"></p></section>
<section id="app" hidden><div class="row between"><h1>Waiting for you</h1><button id="out" type="button">Sign out</button></div>
<p id="err" class="err" role="alert"></p><div id="pending" aria-live="polite"></div>
<p id="none" class="dim">Nothing is waiting. Keep this page open, new requests appear here.</p>
<h2>Which tools ask first</h2><p class="dim">Ticked tools ask you every time. Untick a tool only if you are fine with the agent using it alone.</p><div id="servers"></div>
<h2>Agents</h2><div id="agents"></div>
<h2>Recent calls</h2><table id="recent"></table><p id="log" class="dim"></p></section>
<p id="lost" class="err" role="alert" hidden>No connection. The page works while a protected agent is running, or start it with: npx openstatera approvals</p>
</main><script>${PAGE_JS}</script></body></html>`;
