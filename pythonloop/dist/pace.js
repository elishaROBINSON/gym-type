/* Smooth landscape motion driven only by deliberate character input. */
class TypingPace {
  static BASE_SPEED=0.245; // 30% slower than the previous 0.35 idle rate.
  static MAX_SPEED=2;
  constructor(){this.activity=0;this.speed=TypingPace.BASE_SPEED;}
  pulse(){this.activity=Math.min(10,this.activity+1);}
  reset(){this.activity=0;this.speed=TypingPace.BASE_SPEED;}
  step(seconds){
    const dt=Math.max(0,Math.min(seconds,5));
    this.activity*=Math.exp(-dt);
    const desired=Math.min(TypingPace.MAX_SPEED,TypingPace.BASE_SPEED+this.activity*0.4);
    const response=desired>this.speed?0.4:1.1;
    this.speed=Math.min(TypingPace.MAX_SPEED,this.speed+(desired-this.speed)*(1-Math.exp(-dt/response)));
    return this.speed;
  }
}
if(typeof module!=='undefined')module.exports=TypingPace;
