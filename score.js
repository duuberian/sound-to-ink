export const beat=.625;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function voiceAt(y){return y<.34?'melody':y<.68?'chord':'bass'}
export function makeNotes(t,x,y){const step=Math.ceil(t/beat),at=step*beat,bar=Math.floor(step/16),root=[48,45,53,55][bar%4],voice=voiceAt(y),scale=bar%4===1?[0,2,3,7,10]:[0,2,4,7,9];const pitch=root+12+scale[Math.min(4,Math.floor(clamp(x)*5))];return (voice==='chord'?[root,root+(bar%4===1?3:4),root+7]:[voice==='bass'?root-12:pitch]).map((note,i)=>({t:at,note,voice,duration:voice==='chord'?beat*3:voice==='bass'?beat*1.5:beat*.8,velocity:.55+i*.03}));}
export function stem(t){return .53}
// One ornament per four beats, never one branch per chord tone.
export function inkBranches(events){const groups=new Map();for(const e of events){const slot=Math.round(e.t/beat);if(slot%4!==0)continue;const old=groups.get(slot);if(!old||e.note>old.note)groups.set(slot,e);}return [...groups.values()];}
export function notePoint(e,age){const u=clamp(age/(e.duration+1.5)),direction=e.voice==='bass'?1:-1,reach=e.voice==='bass'?.12:.07+clamp((e.note-48)/36)*.06;return {x:e.t+age,y:stem(e.t+age)+direction*Math.sin(u*Math.PI)**2*reach};}
// Local pigment load: quiet hairline, swelling with each note's attack then drying.
export function inkPressure(time,events){let load=.12;for(const e of events){const a=time-e.t;if(a>=0&&a<2.5)load+=e.velocity*(e.voice==='bass'?.72:.38)*Math.sin(Math.min(1,a/.16)*Math.PI/2)*Math.exp(-a/ .65);}return clamp(load,.10,.95);}
export function schedule(ctx,out,e,when){const osc=ctx.createOscillator(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type=e.voice==='bass'?'sine':'triangle';osc.frequency.value=440*2**((e.note-69)/12);filter.type='lowpass';filter.frequency.value=e.voice==='chord'?1100:2200;const gain=e.velocity*(e.voice==='chord'?.055:.13),end=when+e.duration; amp.gain.setValueAtTime(0,when);amp.gain.linearRampToValueAtTime(gain,when+.025);amp.gain.exponentialRampToValueAtTime(.0001,end+.5);osc.connect(filter).connect(amp).connect(out);osc.start(when);osc.stop(end+.55);}
