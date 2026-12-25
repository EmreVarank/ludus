import { pathToFileURL } from 'node:url';
import { s, newGame, rival, foes, maxHp, gain, price, power, begin, resolveTurn } from '../src/rules.ts';

// The first point is the class bonus. Spend the other points in order, including level-ups.
const builds = [
  ['Güç',0,[0]],
  ['Dengeli',0,[0,1,3,4,0,1]],
  ['Muhafız',1,[1,4,0,1,3,4]],
  ['Avcı',2,[2,0,2,1,0]],
  ['Büyü',1,[7,0,7,1,3]],
];
const shopping = [[0,1],[1,1],[2,1],[3,1],[4,1],[0,2]];
export function scenarios(){
  const cases=[];
  for(const [label,origin,order] of builds){
    Object.assign(s,newGame(),{created:true,origin});
    s.stat[origin]++;
    let next=0,point=0;
    for(let i=0;i<foes.length;i++){
      while(s.points>0){
        s.stat[order[point++%order.length]]++;
        s.points--;
      }
      // Rest is free. Budget for one meal per fight and replace any spent salve.
      s.day=i+1;
      s.gold-=10+(i?18:0);
      s.meal=true;
      s.salve=1;
      if(s.gold<0)throw Error('Yetersiz bütçe');
      while(next<shopping.length){
        const [slot,item]=shopping[next];
        const cost=price(slot,item);
        if(s.gold<cost)break;
        s.gold-=cost;
        s.owned[slot].push(item);
        s.gear[slot]=item;
        next++;
      }
      s.hp=maxHp();
      const opponent=rival();
      cases.push({label,opponent,hero:structuredClone(s)});
      s.gold+=opponent.gold;
      s.fame+=(i+1)*10;
      gain(opponent.xp);
      s.rank++;
    }
  }
  return cases;
}

const quick=0,heavy=1,parry=2,salve=3,moon=4;
const spend=(fallback)=>()=>s.fight.focus>=3?heavy:fallback;
function withAid(policy){
  return ()=>{
    if(s.stat[7]&&!s.fight.cast&&s.fight.focus>=2&&s.hp<=maxHp()-8-4*s.stat[7])return moon;
    if(!s.fight.used&&s.salve&&s.hp<=maxHp()-45)return salve;
    return policy();
  };
}
// Only the completed turn and the public health, gear and focus values are available to the bot.
function adaptive(){
  const f=s.fight;
  const magic=s.stat[7]&&!f.cast&&f.focus>=2;
  if(magic && f.hp<=15+5*s.stat[7])return moon;
  if(f.previous==='g'&&f.hp<=power())return quick;
  if(f.focus>=3&&f.hp<=Math.ceil(power()*1.85)+4*s.stat[3])return heavy;
  if(f.previous==='l'||f.previous==='p')return parry;
  if(f.previous==='h'&&!f.used&&s.salve&&s.hp<=maxHp()-45)return salve;
  if(magic&&s.hp<=maxHp()-8-4*s.stat[7])return moon;
  if(f.focus>=3)return heavy;
  return f.previous==='g'?quick:parry;
}
export const fixed={
  hızlı:()=>quick, savuştur:()=>parry, 'ağır/hızlı':spend(quick),'ağır/savuştur':spend(parry),
  'ağır/karma':()=>s.fight.focus>=3?heavy:s.fight.focus===0?parry:quick,
  'hızlı+destek':withAid(()=>quick),'ağır/hızlı+destek':withAid(spend(quick)),
  'ağır/savuştur+destek':withAid(spend(parry)),
};
export const policies={...fixed,durumsal:adaptive};

// Paired trials: reserve two draws per turn even when a critical roll is skipped.
function generator(seed){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0;
    let k=Math.imul(seed^(seed>>>15),1|seed);
    k^=k+Math.imul(k^(k>>>7),61|k);
    return ((k^(k>>>14))>>>0)/4294967296;
  };
}
export function trial({hero},policy,runs,seed){
  let random;
  let wins=0,turns=0;
  let draw;
  const roll=()=>{draw++;return random()};
  for(let i=0;i<runs;i++){
    random=generator(seed+Math.imul(i,0x9e3779b1));
    Object.assign(s,hero,{log:[]});
    begin();
    while(s.fight){
      if(s.fight.turn>150)throw Error('Dövüş bitmedi');
      draw=0;
      if(!resolveTurn(policy(),roll))throw Error('Geçersiz hamle');
      if(draw===1)random();
      turns++;
    }
    wins+=Number(s.result.win);
  }
  return {wins,turns};
}
export function measure(runs,seed,strategies=policies){
  const rows=scenarios().map(({hero,label,opponent})=>{
    const row={rakip:opponent.name,yapı:label};
    for(const [name,policy] of Object.entries(strategies)){
      row[name]=trial({hero},policy,runs,seed+opponent.i*99991).wins*100/runs;
    }
    return row;
  });
  const mean=foes.map(([rakip])=>{
    const group=rows.filter(r=>r.rakip===rakip);
    const item={rakip};
    for(const name of Object.keys(strategies))item[name]=group.reduce((a,r)=>a+r[name],0)/group.length;
    return item;
  });
  return {mean,rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const runs=Number(process.argv[2]??1000),seed=Number(process.argv[3]??42);
  if(!Number.isSafeInteger(runs)||runs<1||!Number.isSafeInteger(seed))throw Error('node scripts/balance.mjs [tekrar] [tohum] [--details]');
  const {mean,rows}=measure(runs,seed);
  console.log('Tohum',seed,'· yapı başına tekrar',runs,'· galibiyet %');
  for(const row of process.argv.includes('--details')?rows:mean){
    if(row===mean[0]||row===rows[0])console.log(Object.keys(row).join(' | '));
    console.log(Object.values(row).map(v=>typeof v==='number'?v.toFixed(1):v).join(' | '));
  }
}
