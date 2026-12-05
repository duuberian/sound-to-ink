import test from 'node:test';import assert from 'node:assert/strict';import {stem,inkBranches,inkPressure,makeNotes,beat} from '../score.js';
test('spine stays mathematically straight',()=>{for(let t=-30;t<600;t+=.13)assert.equal(stem(t),.53);});
test('dense chords produce only one branch per four beats',()=>{const events=Array.from({length:32},(_,i)=>makeNotes(i*beat,.5,.5)).flat(),branches=inkBranches(events);assert.equal(events.length,96);assert.equal(branches.length,8);assert.equal(new Set(branches.map(e=>e.t)).size,8);});
test('pigment swells and settles without changing the spine',()=>{const e=makeNotes(0,.5,.9);assert.ok(inkPressure(.2,e)>inkPressure(2,e));assert.ok(inkPressure(.2,e)>inkPressure(-1,e)*2);});
