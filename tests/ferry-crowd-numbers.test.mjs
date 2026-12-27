import test from 'node:test';import assert from 'node:assert/strict';
const {clearNumber,litMarks,numberInk}=await import('../dist/ferry/combat.js');
// 12 units of air sideways, the same the game asks for.
const hits=(q,chars,m)=>Math.min(q.x+7*chars+4,m.cx+m.rx+12)-Math.max(q.x-7*chars-4,m.cx-m.rx-12)>0&&Math.min(q.y+4,m.cy+m.ry)-Math.max(q.y-21,m.cy-m.ry)>0;
test('a floating number with nothing lit nearby stays where it always was',()=>{
 assert.deepEqual(clearNumber({x:100,y:53},[],2),{x:100,y:53,over:0});
 assert.deepEqual(clearNumber({x:100,y:53},[{cx:170,cy:53,rx:14,ry:12}],2),{x:100,y:53,over:0});
});
test('−3 never lands on the attacker\'s 6 standing above the target',()=>{
 // The attacker is one row up and half a step left, health tag on its right shoulder.
 const six={cx:90,cy:48,rx:14,ry:12},q=clearNumber({x:100,y:53},[six],2);
 assert.equal(q.over,0);assert.ok(!hits(q,2,six));
 assert.ok(Math.hypot(q.x-100,q.y-53)<=30,'still reads as the target\'s number');
});
test('boxed in on both shoulders it still finds clear air, inside the board',()=>{
 const marks=[{cx:84,cy:50,rx:14,ry:12},{cx:118,cy:50,rx:14,ry:12}],q=clearNumber({x:100,y:53},marks,2,[0,0,400,400]);
 assert.equal(q.over,0);for(const m of marks)assert.ok(!hits(q,2,m));
 const top=clearNumber({x:100,y:24},[{cx:100,cy:20,rx:14,ry:12}],2,[0,0,400,400]);
 assert.ok(top.y-21>=0&&top.x-18>=0,'never pushed off the board');
});
test('wider numbers ask for more room',()=>{
 const m={cx:136,cy:50,rx:10,ry:10};
 assert.equal(clearNumber({x:100,y:53},[m],1).x,100);
 assert.notDeepEqual(clearNumber({x:100,y:53},[m],3),{x:100,y:53,over:0});
});
test('two blows on one target keep their rows, and a moved number never hides the next',()=>{
 const first=clearNumber({x:100,y:53},[],2);
 assert.deepEqual(clearNumber({x:100,y:29},[numberInk(first,2)],2),{x:100,y:29,over:0},'plain rows are untouched');
 const up=numberInk({x:100,y:34},2),next=clearNumber({x:100,y:29},[up],2);
 assert.equal(next.over,0);assert.notDeepEqual([next.x,next.y],[100,29]);
});
test('who took part decides which marks count, whether or not the fade has run yet',()=>{
 const placed=['unit-S:ram','unit-N:stalker','unit-N:carapace','unit-N:matriarch','building-N:b1'].map(id=>({id})),generals=new Set(['unit-N:matriarch']);
 assert.deepEqual(litMarks(placed,new Set(['S:ram','N:stalker']),generals).map(m=>m.id),['unit-S:ram','unit-N:stalker','unit-N:matriarch']);
 assert.deepEqual(litMarks(placed,new Set(['S:ram','N:b1']),generals).map(m=>m.id),['unit-S:ram','unit-N:matriarch','building-N:b1']);
 assert.equal(litMarks(placed,null,generals).length,5,'a heal lowers nobody');
});
