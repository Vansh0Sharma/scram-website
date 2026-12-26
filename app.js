// Public project links
const repository = 'https://github.com/Vansh0Sharma/scram';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const features = [
 ['Circuit breakers','Block repeated tool calls.','M6 6h20v20H6zM9 6V2h14v4M9 26v4h14v-4M14 12a5 5 0 1 0 4 0M16 10v5'],
 ['Agent budgets','Set spend and token limits.','M2 9l14-7 14 7-14 7zM2 16l14 7 14-7M2 23l14 7 14-7'],
 ['Semantic warnings','Spot repeated plans locally.','M16 2L1 29h30zM16 12v7m0 4v1'],
 ['Context protection','Reject oversized prompts.','M16 2L4 7v9q0 8 12 14 12-6 12-14V7zM12 15h8v7h-8zM13 15v-2a3 3 0 0 1 6 0v2'],
 ['Live telemetry','Watch spend and latency.','M3 28V18h5v10zM14 28V11h5v17zM25 28V4h5v24z'],
 ['Incident reports','Find the turn that tripped a rule.','M6 2h13l8 8v20H6zM19 2v8h8M11 16h11m-11 6h7']
];
$('#features').innerHTML=features.map(([name,desc,path])=>`<article><svg viewBox="0 0 32 32" aria-hidden="true"><path d="${path}"/></svg><div><h3>${name}</h3>${desc}</div></article>`).join('');
const scenarios=[
 ['Repeated search_docs call. Circuit opened for researcher.','search_docs repeated 3 times','LOOP BLOCKED',48],
 ['Researcher reached its $2 budget. Planner and coder continue.','Researcher spent $1.84 of $2.00','BUDGET LIMIT',72],
 ['Researcher prompt rejected. 12,400 tokens exceed the 8,000 limit.','Checking researcher prompt size','PROMPT LIMIT',31]
];
$('#agents').innerHTML=['planner','researcher','coder'].map(name=>`<div class="row"><b>${name}</b><div class="track"><div></div></div><strong>RUNNING</strong></div>`).join('');
function select(group,n){
 all(group+' button').forEach((el,i)=>el.setAttribute('aria-pressed',i===n));
}
let current=0,frame;
const rows=all('.row'),machine=$('.machine');
function demo(n,animate=true){
 cancelAnimationFrame(frame);
 current=n;
 select('#scenarios',n);
 const [result,warning,fault,limit]=scenarios[n];
 $('#fault').textContent=fault;
 document.body.classList.toggle('alternate',n!==0);
 const start=performance.now();
 let last='';
 function draw(now){
  const t=animate&&!motion.matches?Math.min(1,(now-start)/4100):1;
  const phase=t>=.65?'blocked':t>.38?'warning':'running';
  const blocked=phase==='blocked';
  if(last!==phase){
   last=phase;
   document.body.classList.toggle('play',!blocked);
   document.body.classList.toggle('warning',phase==='warning');
   document.body.classList.toggle('tripped',animate&&blocked);
   $('#signal').textContent=phase==='warning'?'CHECKING':'MONITORING';
   rows[1].classList.toggle('blocked',blocked);
   rows[1].style.color=phase==='warning'?'#f5b942':'';
   rows[1].lastElementChild.textContent=blocked?'BLOCKED':phase==='warning'?'WARNING':'RUNNING';
   $('.log').innerHTML='<span>[10:24:'+(blocked?'17':phase==='warning'?'16':'14')+']</span>'+(blocked?result:phase==='warning'?warning:'Monitoring three agents…');
  }
  rows.forEach((r,i)=>r.querySelector('.track div').style.width=(i===1?limit*Math.min(1,t/.65):5+95*t)+'%');
  if(t<1)frame=requestAnimationFrame(draw);
 }
 draw(start);
}
all('#scenarios button').forEach((b,i)=>b.onclick=()=>demo(i));
$('#replay').onclick=machine.onclick=()=>demo(current);
$('#run').onclick=()=>{demo(current);$('#demo').scrollIntoView({block:'nearest'})};
demo(0,false);
machine.onpointermove=e=>{
 if(e.pointerType!=='mouse'||motion.matches)return;
 const box=machine.getBoundingClientRect();
 machine.style.setProperty('--y',((e.clientX-box.left)/box.width-.5)*9+'deg');
 machine.style.setProperty('--x',(.5-(e.clientY-box.top)/box.height)*8+'deg');
};
machine.onpointerleave=()=>machine.removeAttribute('style');
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting)e.target.classList.add('seen');
}),{threshold:.12});
all('section').forEach(s=>observer.observe(s));
function packets(){
 all('.pulses').forEach(g=>{
  g.innerHTML=motion.matches?'':g.dataset.paths.split('|').map((path,i)=>`<circle r="4" fill="white" stroke="none" style="filter:drop-shadow(0 0 5px #78ffba)"><animateMotion dur="${2.1+i*.25}s" begin="-${i*.82}s" repeatCount="indefinite" path="${path}"/></circle>`).join('');
 });
}
packets();motion.addEventListener('change',()=>{packets();demo(current,false)});
const setup=[
  [
    "scram --mock --tui",
    "Mock mode · No API spend",
    "",
    ""
  ],
  [
    "ollama list",
    "Check for qwen3:4b, then configure the local route.",
    "/#3-connect-a-local-ollama-model",
    "Ollama setup"
  ],
  [
    "from openai import OpenAI\n\nbase = \"http://127.0.0.1:8080\"\nresearcher = OpenAI(\n    api_key=\"dummy\", base_url=base + \"/v1\",\n    default_headers={\"X-Agent-Session\": \"sdk-breaker\", \"X-Agent-Node\": \"researcher\",\n                     \"X-Scram-Upstream\": \"chat\"},\n)",
    "Python · Example routes and dummy key for loopback testing.",
    "/blob/main/SDK-QUICKSTART.md",
    "SDK setup"
  ],
  [
    "from anthropic import Anthropic\n\nbase = \"http://127.0.0.1:8080\"\nplanner = Anthropic(\n    api_key=\"dummy\", base_url=base,\n    default_headers={\"X-Agent-Session\": \"sdk-breaker\", \"X-Agent-Node\": \"planner\",\n                     \"X-Scram-Upstream\": \"messages\"},\n)",
    "Python · Example routes and dummy key for loopback testing.",
    "/blob/main/SDK-QUICKSTART.md",
    "SDK setup"
  ],
  [
    "git clone https://github.com/Vansh0Sharma/scram.git\ncd scram\ncargo install --path . --root \"$HOME/.local\" --locked\nexport PATH=\"$HOME/.local/bin:$PATH\"\nscram --version",
    "Requires Git, Rust, Cargo and a system linker.",
    "/#1-install-from-source",
    "Installation guide"
  ]
];
let tab=0,reset;
function quickstart(i){
 $('#more').href=repository+setup[i][2];
 $('#more').textContent=i?setup[i][3]+' ↗':'';
 $('.command').classList.toggle('multi',i>=2);
 clearTimeout(reset);tab=i;select('#setup',i);
 $('code').textContent=setup[i][0];$('#note').textContent=setup[i][1];
 $('#copy').textContent='⧉';
}
$('#source').onclick=()=>quickstart(4);
all('#setup button').forEach((b,i)=>b.onclick=()=>quickstart(i));quickstart(0);
$('#copy').onclick=async()=>{
 const cmd=$('code').textContent;
 try{await navigator.clipboard.writeText(cmd)}
 catch{
  const range=document.createRange();range.selectNodeContents($('code'));
  getSelection().removeAllRanges();getSelection().addRange(range);
  if(!document.execCommand('copy')){$('#note').textContent='Command selected. Press Ctrl+C or ⌘C.';return}
 }
 if(cmd!==$('code').textContent)return;
 $('#copy').textContent='✓';$('#note').textContent='Copied to clipboard';
 clearTimeout(reset);reset=setTimeout(()=>quickstart(tab),1800);
};
const dialog=$('dialog');
function guide(title,body){
 $('dialog h2').textContent=title;
 $('#guide').innerHTML=body;
 dialog.showModal();
}
$('#jump').onclick=()=>dialog.close();
all('[data-doc]').forEach(b=>b.onclick=()=>guide('Quick reference','<p><b>Run a mock session</b></p><p>Once installed, run <code>scram --mock --tui</code> and press <code>q</code> to quit. The browser demo uses simulated events.</p><p><b>Connect an SDK</b></p><p>Use the address printed by Scram. Append <code>/v1</code> for OpenAI. Set <code>X-Agent-Session</code> and <code>X-Agent-Node</code> to identify each caller.</p><p><a class="under" href="'+repository+'#readme">Project README ↗</a> · <a class="under" href="'+repository+'/blob/main/SDK-QUICKSTART.md">SDK guide ↗</a></p>'));
all('.repo').forEach(a=>a.href=repository+(a.id==='contributors'?'/graphs/contributors':''));
