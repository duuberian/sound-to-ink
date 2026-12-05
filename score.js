export const beat=.625;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function voiceAt(y){return y<.34?'melody':y<.68?'chord':'bass'}
// Fifteen diatonic pitches across two octaves, with eighth-note timing.
export const noteStep=beat/2;
export function makeNotes(t,x,y){
 const step=Math.ceil(t/noteStep),at=step*noteStep,bar=Math.floor(step/32),root=[48,45,53,55][bar%4],voice=voiceAt(y);
 const scale=bar%4===1?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
 const degree=Math.min(14,Math.floor(clamp(x)*15));
 const pitch=d=>scale[d%7]+12*Math.floor(d/7);
 const chordDegree=Math.min(6,Math.floor(clamp(x)*7));
 const notes=voice==='chord'?[0,2,4].map(d=>root+pitch(chordDegree+d)):[root+(voice==='bass'?-12:12)+pitch(degree)];
 return notes.map((note,i)=>({t:at,note,voice,duration:voice==='chord'?beat*3:voice==='bass'?beat*1.5:beat*.8,velocity:.55+i*.03}));
}
// A slow travelling wave, lifted by the actual notes rather than random jitter.
export function stem(t,events=[]){let swell=0;for(const e of events){const age=t-e.t,life=e.duration+1.5;if(age<0||age>life)continue;const u=age/life,envelope=Math.sin(Math.PI*u)**2;swell+=Math.sin(u*Math.PI*2)*(e.voice==='bass'?-.13:.075)*e.velocity*envelope;}return .53+.065*Math.sin(t*1.25)+.025*Math.sin(t*2.6+.7)+.12*Math.tanh(swell/.12);}
// One coherent flourish per phrase; chord tones never become separate branches.
export function inkBranches(events){const groups=new Map();for(const e of events){const slot=Math.round(e.t/beat),phrase=Math.floor(slot/4);const old=groups.get(phrase);if(!old||e.t<old.t||(e.t===old.t&&e.note>old.note))groups.set(phrase,e);}return [...groups.values()];}
export function notePoint(e,age,events=[],strand=0){const life=e.duration+1.5,u=clamp(age/life),envelope=Math.sin(u*Math.PI)**2,direction=e.voice==='bass'?1:-1,pitch=clamp((e.note-36)/48),reach=e.voice==='bass'?.27:.19+pitch*.15;const x=e.t+age+Math.sin(2*Math.PI*u)*envelope*(e.voice==='melody'?.7:.35);const petal=e.voice==='melody'?Math.sin(2*Math.PI*u):e.voice==='chord'?1+.22*Math.sin(3*Math.PI*u):1;return {x,y:stem(x,events)+direction*envelope*reach*petal*(1-strand*.22)};}
// Local pigment load: quiet hairline, swelling with each note's attack then drying.
export function inkPressure(time,events){let load=.12;for(const e of events){const a=time-e.t;if(a>=0&&a<2.5)load+=e.velocity*(e.voice==='bass'?.72:.38)*Math.sin(Math.min(1,a/.16)*Math.PI/2)*Math.exp(-a/ .65);}return clamp(load,.10,.95);}
export function schedule(ctx,out,e,when){const osc=ctx.createOscillator(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type=e.voice==='bass'?'sine':'triangle';osc.frequency.value=440*2**((e.note-69)/12);filter.type='lowpass';filter.frequency.value=e.voice==='chord'?1100:2200;const gain=e.velocity*(e.voice==='chord'?.055:.13),end=when+e.duration; amp.gain.setValueAtTime(0,when);amp.gain.linearRampToValueAtTime(gain,when+.025);amp.gain.exponentialRampToValueAtTime(.0001,end+.5);osc.connect(filter).connect(amp).connect(out);osc.start(when);osc.stop(end+.55);}
