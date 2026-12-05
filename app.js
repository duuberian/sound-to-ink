import {getStroke} from './vendor/perfect-freehand.mjs?v=20261205-notes2';
import {beat,noteStep,clamp,makeNotes,stem,notePoint,schedule,inkBranches,inkPressure} from './score.js?v=20261205-notes2';
const $=id=>document.getElementById(id),canvas=$('ink'),g=canvas.getContext('2d');
let ctx,out,running=false,recording=false,replaying=false,t=0,last=performance.now(),events=[],song=null,pointer=null,lastStep=-1,replayIndex=0,w=0,h=0,grain;
function resize(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0);const p=document.createElement('canvas');p.width=p.height=180;const c=p.getContext('2d'),im=c.createImageData(180,180);let s=137;for(let i=0;i<im.data.length;i+=4){s=(Math.imul(s,1664525)+1013904223)>>>0;im.data[i]=im.data[i+1]=im.data[i+2]=60;im.data[i+3]=s%14;}c.putImageData(im,0,0);grain=g.createPattern(p,'repeat');}addEventListener('resize',resize);resize();
function status(s){$('status').textContent=s;}
async function audio(){if(!ctx){ctx=new AudioContext();out=ctx.createGain();out.gain.value=.7;out.connect(ctx.destination);}await ctx.resume();}
function ui(){$('play').textContent=running?'Pause':'Play';$('play').classList.toggle('active',running);$('record').textContent=recording?'Stop recording':'Record';$('record').classList.toggle('active',recording);for(const id of ['replay','save','wav'])$(id).disabled=!song||recording;$('open').disabled=recording;}
async function start(){await audio();running=true;last=performance.now();ui();}
function reset(){t=0;events=[];lastStep=-1;replayIndex=0;}
function addNotes(x,y){const step=Math.ceil(t/noteStep);if(step===lastStep)return;lastStep=step;const notes=makeNotes(t,x,y);for(const e of notes){events.push(e);schedule(ctx,out,e,ctx.currentTime+Math.max(0,e.t-t));}status(`${notes[0].voice==='chord'?'Harmony':notes[0].voice==='bass'?'Bass':'Melody'} · ${recording?'recording your song':'following your hand'}`);}
$('play').onclick=async()=>{try{if(running){running=false;await ctx.suspend();}else await start();ui();}catch(e){status('Audio could not start: '+e.message);}};
$('record').onclick=async()=>{try{if(recording){recording=false;song={version:1,duration:Math.max(t,...events.map(e=>e.t+e.duration+.6)),events:events.map(e=>({...e}))};status(song.events.length?'Song captured. Replay the same notes and drawing, or save it.':'No notes yet. Record again and drag on the paper.');}else{await audio();out.gain.cancelScheduledValues(ctx.currentTime);out.disconnect();out=ctx.createGain();out.gain.value=.7;out.connect(ctx.destination);reset();recording=true;replaying=false;await start();status('Recording · drag to compose. Press Stop recording when finished.');}ui();}catch(e){status(e.message);}};
$('replay').onclick=async()=>{try{await audio();out.disconnect();out=ctx.createGain();out.gain.value=.7;out.connect(ctx.destination);reset();replaying=true;await start();status('Replaying your song · the same notes, the same drawing.');}catch(e){status(e.message);}};
canvas.onpointerdown=async e=>{if(replaying)return;canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX/w,y:e.clientY/h};try{await start();if(pointer)addNotes(pointer.x,pointer.y);}catch(err){pointer=null;status(err.message);}};
canvas.onpointermove=e=>{if(pointer?.id===e.pointerId){pointer.x=clamp(e.clientX/w);pointer.y=clamp(e.clientY/h);}};
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>pointer=null);
let keyX=.5,keyY=.5;canvas.onkeydown=async e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;e.preventDefault();keyX=clamp(keyX+(e.key==='ArrowRight'?1/14:e.key==='ArrowLeft'?-1/14:0));keyY=clamp(keyY+(e.key==='ArrowDown'?.34:e.key==='ArrowUp'?-.34:0));if(e.key===' '&&!replaying){await start();addNotes(keyX,keyY);}};
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('save').onclick=()=>download(new Blob([JSON.stringify(song)],{type:'application/json'}),'my-ink-song.json');
$('open').onchange=async()=>{try{const file=$('open').files[0];if(!file)return;if(file.size>2e6)throw Error('Song file is too large.');const s=JSON.parse(await file.text());if(s.version!==1||!Number.isFinite(s.duration)||s.duration<=0||s.duration>600||!Array.isArray(s.events)||s.events.length>15000||s.events.some(e=>!Number.isFinite(e.t)||e.t<0||e.t>s.duration||!Number.isFinite(e.note)||e.note<24||e.note>96||!Number.isFinite(e.duration)||e.duration<=0||e.duration>10||!Number.isFinite(e.velocity)||e.velocity<0||e.velocity>1||!['melody','chord','bass'].includes(e.voice)))throw Error('This is not a supported ink song.');song={version:1,duration:s.duration,events:s.events.sort((a,b)=>a.t-b.t)};ui();status('Song opened. Press Replay to hear and see it.');}catch(e){status(e.message);}finally{$('open').value='';}};
$('wav').onclick=async()=>{const button=$('wav');button.disabled=true;try{status('Rendering your audio…');const offline=new OfflineAudioContext(1,Math.ceil((song.duration+1)*44100),44100),master=offline.createGain();master.gain.value=.7;master.connect(offline.destination);song.events.forEach(e=>schedule(offline,master,e,e.t));const buffer=await offline.startRendering(),samples=buffer.getChannelData(0),bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes);const word=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};word(0,'RIFF');v.setUint32(4,36+samples.length*2,true);word(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,44100,true);v.setUint32(28,88200,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,samples.length*2,true);samples.forEach((n,i)=>v.setInt16(44+i*2,clamp(n,-1,1)*32767,true));download(new Blob([bytes],{type:'audio/wav'}),'my-ink-song.wav');status('Audio exported. Save song also keeps the drawing for replay.');}catch(e){status('Export failed: '+e.message);}finally{ui();}};
// Pressure outlines rather than repeated noisy parallel polylines. The soft outer
// deposit suggests capillary absorption; the core retains crisp wet pigment.
function paintInk(points,size,alpha=1,taper=false){
  const outline=getStroke(points,{size,thinning:.85,smoothing:.65,streamline:0,simulatePressure:false,start:{taper:taper?12:0},end:{taper:taper?22:0},last:true});
  if(outline.length<3)return;
  const path=new Path2D();path.moveTo(...outline[0]);for(let i=1;i<outline.length;i++)path.lineTo(...outline[i]);path.closePath();
  g.save();g.globalAlpha=alpha;g.fillStyle='#28382f';g.shadowColor='#334a3838';g.shadowBlur=2.5;g.fill(path);g.shadowBlur=0;g.fillStyle='#17271ed0';g.fill(path);g.restore();
}
function render(){
  g.fillStyle='#f4f1e9';g.fillRect(0,0,w,h);
  const speed=w/18,head=w*.75,px=s=>head+(s-t)*speed,py=y=>h*(.23+y*.48);
  const visible=events.filter(e=>e.t<=t&&e.t>t-24),points=[];
  // A continuous wave with note-driven swells and space between flourishes.
  for(let s=t-18;s<=t+.001;s+=.035)points.push([px(s),py(stem(s,visible)),inkPressure(s,visible)]);
  paintInk(points,8,.94);
  for(const e of inkBranches(visible)){
    const life=e.duration+1.5,age=Math.min(life,t-e.t),fade=clamp((18-(t-e.t))/3);
    if(age<=0)continue;
    const strands=e.voice==='chord'?3:e.voice==='bass'?2:1;
    for(let strand=strands-1;strand>=0;strand--){
      const branch=[];
      for(let a=0;a<age;a+=.025){const p=notePoint(e,a,visible,strand),u=a/life;branch.push([px(p.x),py(p.y),.09+e.velocity*.8*Math.sin(Math.PI*u)**2]);}
      const end=notePoint(e,age,visible,strand);branch.push([px(end.x),py(end.y),.09+e.velocity*.8*Math.sin(Math.PI*age/life)**2]);
      paintInk(branch,strand?2:e.voice==='bass'?7:4.5,fade*(strand?.32:.85),true);
    }

  }
  // Paper grain crosses the pigment too, instead of making every mark wobble.
  g.fillStyle=grain;g.fillRect(0,0,w,h);
}
function frame(now){const dt=Math.min((now-last)/1000,.05);last=now;if(running){t+=dt;if(replaying){while(replayIndex<song.events.length&&song.events[replayIndex].t<=t+.08){const e=song.events[replayIndex++];events.push(e);schedule(ctx,out,e,ctx.currentTime+Math.max(0,e.t-t));}if(t>=song.duration){running=false;replaying=false;status('End of your song. Replay it, or play something new.');ui();}}else if(pointer)addNotes(pointer.x,pointer.y);if(!recording&&!replaying)events=events.filter(e=>e.t>t-24);if(recording&&t>=599)$('record').click();}render();requestAnimationFrame(frame);}requestAnimationFrame(frame);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){running=false;ctx?.suspend();pointer=null;ui();status('Paused while away. Press Play to continue.');}});
Object.defineProperty(window,'inkDiagnostics',{get:()=>({time:t,running,recording,replaying,events:events.map(e=>({...e})),song:song?structuredClone(song):null})});
ui();
