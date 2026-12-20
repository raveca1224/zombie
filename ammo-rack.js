/* The grid keeps its slots in place as cartridges are fired and reloaded. */
(() => {
  'use strict';
  function tumble(delay,fall,travel,spin){
    return {
      options:{delay,duration:860,easing:'linear',fill:'both'},
      frames:[
        {offset:0,opacity:0,transform:'translate(0,0)'},
        {offset:.04,opacity:.88,transform:'translate(3px,-2px) rotate(7deg)',easing:'cubic-bezier(.08,.42,.38,1)'},
        {offset:.25,opacity:.89,transform:`translate(${travel*.65}px,${Math.min(4,fall)}px) rotate(${spin*.3}deg)`,easing:'cubic-bezier(.46,.06,.95,.42)'},
        {offset:.71,opacity:.86,transform:`translate(${travel}px,${fall}px) rotate(${spin}deg)`},
        {offset:.77,opacity:.83,transform:`translate(${travel+6}px,${Math.max(0,fall-14)}px) rotate(${spin+22}deg)`},
        {offset:.86,opacity:.75,transform:`translate(${travel+12}px,${fall}px) rotate(${spin+39}deg)`},
        {offset:1,opacity:0,transform:`translate(${travel+18}px,${fall}px) rotate(${spin+52}deg)`}
      ]
    };
  }
  const stagger=(index,count)=>index*Math.min(16,218/Math.max(1,count-1));
  class Rack {
    constructor(grid,debris){
      Object.assign(this,{grid,debris,capacity:0,count:0,ammoKey:'',feeds:new Map()});
    }
    clear(){
      for(const feed of this.feeds.values())feed.cancel();
      this.feeds.clear();
      this.debris.replaceChildren();
    }
    update(count,capacity,{reload=false,motion=true,ammoSlots=null,weapon='rifle',ammoKey=''}={}){
      if(capacity!==this.capacity||ammoKey!==this.ammoKey){
        this.clear();
        this.grid.innerHTML=IronFirearm.cartridges(count,capacity,{ammoSlots,weapon});
        this.ammoKey=ammoKey;
      }else if(count!==this.count){
        const from=Math.min(this.count,count),to=Math.max(this.count,count);
        if(reload&&motion&&count>this.count)this.replace(from,to);
        for(let i=from;i<to;i++){
          const round=this.grid.children[i],spent=i>=count;
          if(spent){
            this.feeds.get(round)?.cancel();
            this.feeds.delete(round);
          }
          round.classList.toggle('is-spent',spent);
        }
      }
      if(count!==this.count||capacity!==this.capacity)this.grid.setAttribute('aria-label',`남은 탄약 ${count}발`);
      this.count=count;this.capacity=capacity;
    }
    replace(from,to){
      const area=this.debris.getBoundingClientRect();
      if(!area.width||!area.height)return;
      const rounds=Array.from(this.grid.children).slice(from,to);
      const maxCases=8,step=Math.max(1,Math.ceil(rounds.length/maxCases));
      const sampled=rounds.filter((_,idx)=>idx%step===0).slice(0,maxCases);
      const slots=sampled.map(round=>round.getBoundingClientRect());
      for(const [i,round] of sampled.entries()){
        if(!round.animate)break;
        const oldFeed=this.feeds.get(round);
        oldFeed?.cancel();
        const {left,top,width,height}=slots[i],x=left-area.left,y=top-area.top;
        const delay=stagger(sampled.length-1-i,sampled.length),slide=Math.min(94,x+width);
        const casing=round.cloneNode(true);
        casing.classList.add('falling-case');
        Object.assign(casing.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
        this.debris.append(casing);
        const travel=45+(i*31)%95,spin=(i%2?-1:1)*(90+(i*53)%230);
        const fall=Math.max(16,area.height-y-height-9-(i*11)%19);
        const {options,frames}=tumble(delay+106,fall,travel,spin);
        const falling=casing.animate(frames,options);
        falling.addEventListener('finish',()=>casing.remove(),{once:true});
        const entry=round.animate([
          {transform:`translateX(-${slide}px)`,opacity:0,offset:0},
          {opacity:1,offset:.33},
          {transform:'translateX(0)',opacity:1,offset:.83},
          {transform:'translateX(0)',opacity:1,offset:1}
        ],{delay,duration:156,fill:'both',easing:'cubic-bezier(.19,.69,.26,1)'});
        entry.addEventListener('finish',()=>{
          if(this.feeds.get(round)===entry){entry.cancel();this.feeds.delete(round);}
        },{once:true});
        this.feeds.set(round,entry);
      }
    }
  }
  globalThis.IronAmmoRack={Rack};
})();
