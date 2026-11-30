const assert = require('assert');
const W = require('../js/wip.js');
const ana={id:'a',fullName:'Ana Souza'}, bruno={id:'b',fullName:'Bruno Lima'}, carla={id:'c',fullName:'Carla Dias'};
const members=[ana,bruno,carla];
const cards=[
 {id:1,idList:'dev',members:[ana]},{id:2,idList:'dev',members:[ana]},{id:3,idList:'dev',members:[ana,bruno]},
 {id:4,idList:'qa',members:[bruno]},{id:5,idList:'todo',members:[carla]},{id:6,idList:'dev',members:[carla],closed:true},
];
// per list: dev limit 2, qa default 3
let cfg=W.normalizeConfig({defaultLimit:3,scope:'perList',mappedLists:{dev:{limit:2},qa:{limit:''}}});
let load=W.computeLoad(cfg,cards);
assert.deepStrictEqual(W.statusFor(cfg,load,'a','dev'),{count:3,limit:2,remaining:0,atLimit:true,over:true});
assert.strictEqual(W.statusFor(cfg,load,'b','qa').limit,3);
assert.strictEqual(W.statusFor(cfg,load,'c','todo'),null);           // unmapped
assert.strictEqual(W.statusFor(cfg,load,'c','dev').count,0);          // closed card ignored
let al=W.cardAlerts(cfg,load,cards[2]); assert.deepStrictEqual(al.map(x=>x.member.id),['a']);
let sg=W.suggestions(cfg,load,members,'dev',['a','b']); assert.deepStrictEqual(sg.map(x=>x.member.id),['c']);
sg=W.suggestions(cfg,load,members,'dev',[]); assert.deepStrictEqual(sg.map(x=>x.member.id),['c','b']); // least loaded first, ana excluded (full)
// total scope
cfg=W.normalizeConfig({defaultLimit:3,scope:'total',mappedLists:{dev:{},qa:{}}});
load=W.computeLoad(cfg,cards);
assert.deepStrictEqual(W.statusFor(cfg,load,'b','dev'),{count:2,limit:3,remaining:1,atLimit:false,over:false});
assert.strictEqual(W.statusFor(cfg,load,'a','qa').count,3);
assert.strictEqual(W.normalizeConfig(null).defaultLimit,2);
console.log('all tests passed');
