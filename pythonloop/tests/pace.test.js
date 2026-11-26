const assert=require('node:assert/strict');
const TypingPace=require('../dist/pace');
function run(pace,seconds,cps=0){let due=0;for(let i=0;i<seconds*60;i++){due+=cps/60;while(due>=1){pace.pulse();due--;}pace.step(1/60);}return pace.speed;}
const idle=new TypingPace();assert.equal(run(idle,5),.245);
const slow=new TypingPace(),fast=new TypingPace();
const slowSpeed=run(slow,5,2),fastSpeed=run(fast,5,8);
assert(slowSpeed>.245);assert(fastSpeed>slowSpeed);assert(fastSpeed<=2);
const before=fast.speed;run(fast,1);assert(fast.speed<before&&fast.speed>.245);
run(fast,15);assert(Math.abs(fast.speed-.245)<.001);
fast.pulse();const first=fast.step(1/60);assert(first-.245<.1,'no sudden speed jumps');
for(let i=0;i<500;i++)fast.pulse();run(fast,1);assert(fast.speed<=2);
const sustained=new TypingPace();run(sustained,30,100);assert(sustained.speed>1.99&&sustained.speed<=2,'sustained typing reaches but never exceeds cap');
fast.reset();assert.equal(fast.speed,.245);assert.equal(fast.activity,0);
console.log('Pace tests passed: idle, speed response, cap, easing, slowdown, and reset');
