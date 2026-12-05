import {Fluid} from './fluid.js';
import {Sound,clamp} from './audio.js';
const $=id=>document.getElementById(id),canvas=$('ink'),sound=new Sound();let fluid,paused=false,time=0,previous=performance.now(),accumulator=0,seed=42,frameCount=0,pendingAttack=0;
const settings={gain:1,viscosity:.3,persistence:.7};
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
const state={steps:0,levels:sound.levels,ready:false};
try{fluid=new Fluid(canvas);for(let i=0;i<36;i++){const t=i/35,a=t*5.5;fluid.splat(.37+Math.sin(a)*(.02+t*.035)/fluid.aspect,.42+t*.16,Math.cos(a)*32,20+Math.sin(a)*24,.20,.004+t*.006);}state.ready=true;}catch(e){$('error').textContent=e.message;$('error').hidden=false;document.querySelectorAll('button,input').forEach(el=>{if(el.id!=='panelToggle')el.disabled=true;});}
for(const key of Object.keys(settings))$(key).addEventListener('input',()=>{settings[key]=+$(key).value;$(key+'Value').textContent=key==='gain'?settings[key].toFixed(1)+'×':settings[key].toFixed(2);});
function setStatus(text){$('status').textContent=text;}
function updateSources(){document.querySelectorAll('.sources button').forEach(el=>el.classList.toggle('active',(el.id==='demo'&&sound.mode==='demo')||(el.id==='mic'&&sound.mode==='mic')||(el.dataset.tone&&sound.mode==='tone'&&el.dataset.tone===state.tone)));$('stop').hidden=sound.mode==='none';}
let request=0;
async function start(action,message){const id=++request;setStatus('Opening audio…');try{if(await action()&&id===request){setStatus(message);updateSources();}}catch(e){if(id!==request)return;sound.stop();updateSources();setStatus(e.name==='NotAllowedError'?'Microphone permission was not granted. Use Open audio or Play study instead.':e.name==='NotFoundError'?'No microphone was found. Use Open audio or Play study instead.':e.message||'Could not open this audio source.');}}
$('demo').onclick=()=>start(()=>sound.demo(),'Study: bass → mids → texture → together. A 24-second loop.');
$('mic').onclick=()=>start(()=>sound.microphone(),'Listening locally. Microphone is not played back or recorded.');
$('file').onchange=()=>{const file=$('file').files[0];if(file)start(()=>sound.file(file,error=>{setStatus(error||'Track ended. The water is settling.');updateSources();}),`Playing ${file.name} · stays on this device.`);$('file').value='';};
document.querySelectorAll('[data-tone]').forEach(el=>el.onclick=()=>{state.tone=el.dataset.tone;start(()=>sound.tone(+el.dataset.tone),`${el.textContent} sine wave. Watch the corresponding current.`);});
$('stop').onclick=()=>{request++;sound.stop();updateSources();setStatus('Sound stopped. The water is settling.');};
$('clear').onclick=()=>fluid?.clear();
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume ink':'Pause ink';$('pause').setAttribute('aria-pressed',String(paused));accumulator=0;};
$('panelToggle').onclick=()=>{const hidden=!$('panel').hidden;$('panel').hidden=hidden;$('panelToggle').textContent=hidden?'Show controls':'Hide controls';$('panelToggle').setAttribute('aria-expanded',String(!hidden));};
let pointer=null;canvas.addEventListener('pointerdown',e=>{if(!fluid)return;canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};if(!paused)fluid.splat(e.clientX/innerWidth,1-e.clientY/innerHeight,0,0,.3,.018);});
canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId||!fluid)return;const dx=clamp((e.clientX-pointer.x)*2,-100,100),dy=clamp((pointer.y-e.clientY)*2,-100,100);if(!paused)fluid.splat(e.clientX/innerWidth,1-e.clientY/innerHeight,dx,dy,.16,.012);pointer.x=e.clientX;pointer.y=e.clientY;});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,()=>pointer=null);
let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>fluid?.resize(),120);});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state.ready=false;$('error').textContent='The graphics context was lost. Reload to restart the ink.';$('error').hidden=false;sound.stop();});
addEventListener('pagehide',()=>sound.stop());
document.addEventListener('visibilitychange',()=>{previous=performance.now();accumulator=0;if(sound.ctx){if(document.hidden)sound.ctx.suspend();else if(sound.mode!=='none')sound.ctx.resume().catch(()=>setStatus('Audio paused by your browser. Choose a source to resume.'));}});
function drive(s,dt){if(s.loud<.003)return;const scale=dt*60,phase=time*.23;
 // A pair of counterflowing wide jets: low frequencies displace whole bodies of water.
 for(let i=0;i<2;i++){const side=i?1:-1,x=.40+side*.11/fluid.aspect,y=.50+Math.sin(phase+side)*.06;const strength=s.bass*(.65+s.attack*4);fluid.splat(x,y,side*strength*3*scale,Math.cos(phase+side)*strength*2*scale,s.loud*.032*scale,.027+s.bass*.02);}
 // Midrange rotates two smaller jets; it also changes the solver's vorticity confinement.
 if(s.mid>.01){const a=time*.8;for(let i=0;i<2;i++){const q=a+i*Math.PI;fluid.splat(.40+Math.cos(q)*.075/fluid.aspect,.50+Math.sin(q)*.075,-Math.sin(q)*s.mid*4*scale,Math.cos(q)*s.mid*4*scale,s.mid*.028*scale,.012);}}
 // High-frequency energy creates small local shear rather than large radial explosions.
 if(s.high>.015){const a=random()*Math.PI*2,r=.04+random()*.13;fluid.splat(.40+Math.cos(a)*r/fluid.aspect,.50+Math.sin(a)*r,Math.sin(a)*s.high*8*scale,-Math.cos(a)*s.high*8*scale,s.high*.04*scale,.004+s.high*.003);}
}
function tick(now){requestAnimationFrame(tick);if(!fluid||!state.ready||document.hidden)return;const elapsed=Math.min((now-previous)/1000,.05);previous=now;const s=sound.sample(elapsed,settings.gain);if(!paused){accumulator=Math.min(accumulator+elapsed,.05);pendingAttack=Math.max(pendingAttack,s.attack);let onset=pendingAttack;while(accumulator>=1/60){time+=1/60;drive({...s,attack:onset},1/60);onset=0;pendingAttack=0;fluid.step(1/60,{...settings,mid:s.mid,high:s.high});accumulator-=1/60;state.steps++;}}fluid.render();if(frameCount++%6===0){for(const k of ['bass','mid','high'])$(k).value=s[k];}}
requestAnimationFrame(tick);
// Read-only diagnostics for repeatable browser verification.
Object.defineProperty(window,'inkDiagnostics',{get:()=>({ready:state.ready,steps:state.steps,paused,mode:sound.mode,levels:{...sound.levels},size:fluid?[fluid.velocity.read.width,fluid.velocity.read.height]:[],glError:fluid?.gl.getError()})});
