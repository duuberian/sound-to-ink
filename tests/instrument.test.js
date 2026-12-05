import test from 'node:test';import assert from 'node:assert/strict';import {makeNotes,stem,notePoint,beat,noteStep} from '../score.js';
test('notes land on beats and voices follow height',()=>{for(const [y,voice]of [[.1,'melody'],[.5,'chord'],[.9,'bass']]){for(let t=0;t<80;t+=.17){const notes=makeNotes(t,.6,y);assert.equal(notes[0].voice,voice);assert.equal(notes[0].t/noteStep,Math.ceil(t/noteStep));assert.ok(notes.every(e=>e.note>=24&&e.note<=96));}}});
test('branches join the spine at both ends',()=>{for(const e of makeNotes(3,.5,.1)){assert.equal(notePoint(e,0).y,stem(e.t));assert.ok(Math.abs(notePoint(e,e.duration+1.5).y-stem(e.t+e.duration+1.5))<1e-10);}});
test('score is deterministic and minor chord uses minor third',()=>{assert.deepEqual(makeNotes(3,.7,.3),makeNotes(3,.7,.3));const n=makeNotes(10,0,.5);assert.equal(n[1].note-n[0].note,3);});

test('15 distinct melody and bass notes and seven different chords',()=>{
 for(const y of [.1,.9]){const notes=Array.from({length:15},(_,i)=>makeNotes(0,i/14,y)[0].note);assert.equal(new Set(notes).size,15);assert.equal(notes.at(-1)-notes[0],24);}
 const chords=Array.from({length:7},(_,i)=>makeNotes(0,i/6,.5).map(e=>e.note).join(','));assert.equal(new Set(chords).size,7);
});
test('eighth notes respond twice per beat and all pitches stay saveable',()=>{
 assert.equal(makeNotes(.1,0,.1)[0].t,beat/2);
 for(let t=0;t<41;t+=.2)for(const y of [.1,.5,.9])for(let i=0;i<15;i++)assert.ok(makeNotes(t,i/14,y).every(e=>e.note>=24&&e.note<=96));
});
