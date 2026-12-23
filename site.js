'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
let training = false, caseID=0, door=0, chapter=-1;
const sizeQuery = matchMedia('(max-width:740px)');
function pressed(selector, on) {
  all(selector).forEach((node,i) => node.setAttribute('aria-pressed', String(i===on)));
}

function draw() {
  $('#drawing').innerHTML=architectureSVG(training,sizeQuery.matches);
  $('.frame').classList.toggle('training',training);
  pressed('[data-mode]',Number(training));
  $('#viewKey').textContent = training ? 'Training only' : 'At execution';
  $('#viewText').textContent = training
    ? 'MuJoCo provides measurement labels and rewards. Neither policy sees simulator ground truth.'
    : 'The high-level policy selects an Effect from the goal and measured state. The low-level policy turns it into motion.';
}
all('[data-mode]').forEach(b=>b.onclick=()=>{training=b.dataset.mode==='train';draw()});
sizeQuery.addEventListener('change',draw);
$('#saveDiagram').onclick = () => {
  const source=architectureSVG(training,false);
  const data = new Blob([source],{type:'image/svg+xml;charset=utf-8'});
  const a = document.createElement('a');
  a.href=URL.createObjectURL(data);
  a.download='SemanticRL-'+(training?'training':'execution')+'.svg';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2500);
};

// Archived human demonstration. Segment boundaries are half-open and measured in frames.
const fps=20, frameCount=473, cuts=[
  [[2,97],[97,100],[100,126],[126,136],[136,212]],
  [[212,329],[329,339],[339,373],[374,382],[382,459]]
];
const stages=[
  ['MoveTo','Approach the handle.'],
  ['Grasp','Close the gripper on the handle.'],
  ['Articulate','Pull the door open.'],
  ['Release','Let go of the handle.'],
  ['Push','Push the door farther open.']
];
const side=$('#side'), wrist=$('#wrist'), scrub=$('#scrub');
let raf, requestedFrame=2, loaded=false, previous=-1;
function playButton(){
  $('#play use').setAttribute('href',side.paused?'#i-play':'#i-pause');
  $('#play').setAttribute('aria-label',side.paused ? 'Play':'Pause');
}
function syncFrame(frame,force=false) {
  if(!force && previous===frame) return;
  previous=frame;
  door=frame>=212?1:0;
  const stage = cuts[door].findIndex(([start,end])=>start<=frame && frame<end);
  if(force || stage!==chapter) {
    chapter=stage;
    pressed('#effects button',chapter);
  }
  pressed('[data-door]',door);
  $('#frames').textContent='Frame '+String(frame).padStart(3,'0')+' / 472';
  scrub.value=frame;
  scrub.style.setProperty('--progress',(100*frame/(frameCount-1))+'%');
  $('#elapsed').textContent='0:'+String(Math.floor(frame/fps)).padStart(2,'0');
  scrub.setAttribute('aria-valuetext','Frame '+frame+(chapter<0?'':' · '+stages[chapter][0]));
}
function updateVideo(force=false){
  if(!loaded)return;
  const frame = Math.max(0,Math.min(frameCount-1,Math.floor(side.currentTime*fps)));
  syncFrame(frame);
  if(wrist.readyState>=1 && (force || (!wrist.seeking && Math.abs(wrist.currentTime-side.currentTime)>.08))) wrist.currentTime=side.currentTime;
}
function tick(){
  updateVideo();
  if(!side.paused) raf=requestAnimationFrame(tick);
}
function seek(frame) {
  requestedFrame=frame;
  if(side.readyState>=1) {
    loaded=true; side.currentTime=(frame+.5)/fps;
    if(wrist.readyState>=1) wrist.currentTime=side.currentTime;
  }
  syncFrame(frame,true);
}
function playVideo(){
  if(side.ended || side.currentTime>=(frameCount-1)/fps) seek(0);
  wrist.play().catch(()=>{});
  side.play().catch(()=>{wrist.pause();playButton()});
}
function togglePlay(){if(side.paused) playVideo(); else side.pause()}
side.onloadedmetadata=()=>{if(!loaded)seek(requestedFrame)};
wrist.onloadedmetadata=()=>{if(loaded)wrist.currentTime=side.currentTime};
side.onplay=()=>{cancelAnimationFrame(raf);playButton();tick()};
side.onpause=()=>{cancelAnimationFrame(raf);wrist.pause();updateVideo(true);playButton()};
side.onended=()=>{wrist.pause();updateVideo(true);playButton()};
side.onseeked=()=>updateVideo(true);
side.onwaiting=()=>wrist.pause();
side.onplaying=()=>{if(wrist.paused)wrist.play().catch(()=>{})};
$('#play').onclick=togglePlay;
$('.feeds').onclick=togglePlay;
$('#reset').onclick=()=>{seek(0);playVideo()};
scrub.oninput=()=>seek(Number(scrub.value));
all('[data-door]').forEach(b=>b.onclick=()=>seek(cuts[Number(b.dataset.door)][0][0]));
function listEffects(){
  $('#effects').replaceChildren(...stages.map(([effect,description],i)=>{
    const b=document.createElement('button');
    const title=document.createElement('strong'), desc=document.createElement('span');
    title.textContent=effect;
    desc.textContent=description;
    b.append(title,desc);
    b.onclick=()=>{side.pause();seek(cuts[door][i][0])};
    return b;
  }));
  syncFrame(previous<0?2:previous,true);
  playButton();
}

function branch() {
  const paths=[
    [['Articulate','Release','Done'],'The door stays open after release. Skip Push.'],
    [['Release','Push','Push'],'The door is still within reach. Push again to open it wider.'],
    [['Grasp','Articulate','Grasp'],'The handle slips. Grasp it again before pulling.']
  ];
  const [steps,reason]=paths[caseID];
  pressed('[data-case]',caseID);
  $('#path').innerHTML=steps.map(s=>'<span>'+s+'</span>').join('<svg width="31" height="14" viewBox="0 0 31 14" aria-hidden="true"><path d="M1 7h28m-6-6 6 6-6 6"/></svg>');
  $('#reason').textContent=reason;
}
all('[data-case]').forEach(b=>b.onclick=()=>{caseID=Number(b.dataset.case);branch()});

// Only sort official submissions. The project uses a different task split.
const results = $('#submissions');
const methods = Array.from(results.rows);
const focusTypes = new Set(['Visuomotor','VLA']);
function filterMethods(scope) {
  let count = $('#official .project-result').rows.length;
  for (const row of methods) {
    row.hidden = scope !== 'all' && !focusTypes.has(row.cells[1].textContent.trim());
    if (!row.hidden) count++;
  }
  $('#method-count').textContent = count + ' methods';
  all('[data-scope]').forEach(button => {
    button.setAttribute('aria-pressed',String(button.dataset.scope === scope));
  });
}
all('[data-scope]').forEach(button => {
  button.onclick = () => filterMethods(button.dataset.scope);
});
all('#official thead button').forEach(button => {
  button.onclick = () => {
    const header = button.closest('th');
    const ascending = header.getAttribute('aria-sort') === 'descending';
    $('#official [aria-sort]').removeAttribute('aria-sort');
    header.setAttribute('aria-sort',ascending ? 'ascending' : 'descending');
    const score = row => parseFloat(row.cells[header.cellIndex].textContent);
    const sorted = [...methods].sort((a,b) => (ascending ? 1 : -1) * (score(a) - score(b)));
    results.replaceChildren(...sorted);
  };
});
filterMethods('focus');

function menu(on) {
  $('#nav').classList.toggle('visible',on);
  $('#menu').setAttribute('aria-expanded',String(on));
  $('#menu use').setAttribute('href',on?'#i-close':'#i-menu');
}
$('#menu').onclick=()=> menu(!$('#nav').classList.contains('visible'));
document.addEventListener('click', e=>{if(!e.target.closest('#menu')) menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('#nav').classList.contains('visible')){menu(false);$('#menu').focus()}});
const links=all('nav a');
function activeSection(){
  const bottom=window.scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const active=bottom?links.at(-1):links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.33).at(-1)||links[0];
  links.forEach(a=>{if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',activeSection,{passive:true});
window.addEventListener('resize',activeSection);
$('#saveDiagram').title=$('#saveDiagram').getAttribute('aria-label');
// A static host can return HTTP 200 even for a byte range. Both clips are
// smaller than 610 KB, so blob URLs also let users seek on those hosts.
async function mountClip(video){
  const file=video.dataset.src;
  if(location.protocol==='file:'){video.src=file;return}
  try {
    const response=await fetch(file);
    if(!response.ok)throw new Error('Media unavailable');
    video.src=URL.createObjectURL(await response.blob());
  } catch {
    video.src=file;
  }
}
seek(2);
draw();
listEffects();
branch();
activeSection();
playButton();
mountClip(wrist);mountClip(side);
