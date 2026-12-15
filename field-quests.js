/* Records only accepted trials and writes progress back to the active save. */
(() => {
  'use strict';
  class FieldQuests {
    constructor(profile,map){
      this.profile=profile;
      const base=profile.data.base;
      this.trials=new Map();
      this.sites=new Map();
      this.values={...base.questProgress};
      this.start={...this.values};
      this.checkpointAt=0;
      this.clockSecond=-1;this.dirty=false;
      if(!map)return;
      for(const id of Object.keys(base.quests)){
        const quest=IronBaseCampaign.QUESTS[id],rule=quest?.objective;
        if(base.quests[id]!=='active'||!rule||!IronBaseCampaign.canVisit(base,quest.contact)||rule.map&&rule.map!==map||this.values[id]>=quest.count)continue;
        if(!this.trials.has(rule.type))this.trials.set(rule.type,[]);
        this.trials.get(rule.type).push(quest);
        if(rule.location){
          if(!this.sites.has(rule.location)){
            const site=IronQuestLandmarks.create(rule.location);
            this.sites.set(rule.location,{...site,quests:[]});
          }
          this.sites.get(rule.location).quests.push(quest);
        }
      }
    }
    remaining(quest){return Math.max(0,quest.count-(this.values[quest.id]||0));}
    advance(quest,value){
      if(value<=0)return false;
      const before=this.values[quest.id]||0,rule=quest.objective;
      let amount=Math.min(quest.count,rule.mode==='peak'?Math.max(before,value):before+value);
      if(quest.count-amount<1e-7)amount=quest.count;
      if(amount===before)return false;
      this.values[quest.id]=amount;
      this.dirty=true;
      return true;
    }
    record(type,value=1,target='',where=null){
      let changed=false;
      for(const quest of this.trials.get(type)||[]){
        const rule=quest.objective;
        if(rule.target&&rule.target!=='any'&&rule.target!==target)continue;
        if(rule.location&&!IronQuestLandmarks.contains(this.sites.get(rule.location),where))continue;
        changed=this.advance(quest,value)||changed;
      }
      return changed;
    }
    recordKill(enemy){
      const merchant=this.profile.data.base.merchant;
      merchant.unclaimedKills=Math.min(Number.MAX_SAFE_INTEGER,(merchant.unclaimedKills??0)+1);
      this.dirty=true;
      this.record('kill',1,enemy.kind,enemy);
    }
    tick(vehicle,dt=0){
      const {time,odometer,healed}=vehicle;
      this.record('heal',healed-(this.healed||0));
      this.healed=healed;
      const second=Math.floor(time);
      for(const quest of this.trials.get('survive')||[]){
        const site=this.sites.get(quest.objective.location);
        if(site){
          if(this.remaining(quest)&&IronQuestLandmarks.contains(site,vehicle))this.advance(quest,dt);
        }else if(second!==this.clockSecond)this.advance(quest,second);
      }
      if(second!==this.clockSecond){
        this.clockSecond=second;
        this.record('distance',Math.floor(odometer||0));
      }
      if(second>=this.checkpointAt+8){
        this.checkpointAt=second;
        this.flush();
      }
    }
    flush(){
      if(!this.dirty)return;
      const data=this.profile.data,base=data.base;
      if(this.profile.commit({...data,base:{...base,questProgress:{...this.values}}}))this.dirty=false;
    }
    activeAt(site){return site.quests.filter(quest=>this.remaining(quest)>0);}
    navigation(){
      const kinds=['survey','recover','rescue'];
      return [...this.sites.values()].flatMap(site=>{
        const active=this.activeAt(site);
        if(!active.length)return [];
        const kind=kinds.find(type=>active.some(q=>q.objective.type===type))||'activity';
        return [{site,kind,zone:kind==='activity'||kind==='rescue'?site.range:site.radius}];
      });
    }
    entries(){
      return [...this.trials.values()].flat().map(quest=>({quest,before:this.start[quest.id]||0,value:this.values[quest.id]||0}));
    }
    changed(){
      return this.entries().filter(({before,value})=>value>before);
    }
  }
  globalThis.IronFieldQuests={FieldQuests};
})();
