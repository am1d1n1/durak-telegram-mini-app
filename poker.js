// Техасский холдем (безлимитный)
import crypto from 'crypto';
const CATS=['Старшая карта','Пара','Две пары','Тройка','Стрит','Флеш','Фулл-хаус','Каре','Стрит-флеш'];
const five=h=>{const n={};h.forEach(c=>n[c.r]=(n[c.r]||0)+1);
 const r=Object.keys(n).map(Number).sort((a,b)=>n[b]-n[a]||b-a),fl=h.every(c=>c.s===h[0].s);
 const st=r.length===5&&(r[0]-r[4]===4?r[0]:r[0]===14&&r[1]===5?5:0);
 const cat=st&&fl?8:n[r[0]]===4?7:n[r[0]]===3&&n[r[1]]===2?6:fl?5:st?4:n[r[0]]===3?3:n[r[0]]===2&&n[r[1]]===2?2:n[r[0]]===2?1:0;
 const k=st?[st]:r;let v=cat;for(let i=0;i<5;i++)v=v*15+(k[i]||0);return v};
export function best(cards){if(cards.length<5)return null;let v=-1,hand;
 const go=(i,h)=>{if(h.length===5){const x=five(h);if(x>v){v=x;hand=h}return}for(let j=i;j<=cards.length-5+h.length;j++)go(j+1,[...h,cards[j]])};
 go(0,[]);const cat=Math.floor(v/15**5);return{v,hand,name:cat===8&&Math.floor(v/15**4)%15===14?'Роял-флеш':CATS[cat]}}

function comboHint(cards){
 const made=best(cards),n={};cards.forEach(c=>n[c.r]=(n[c.r]||0)+1);
 const pair=Object.values(n).filter(x=>x>=2).length,trip=Object.values(n).some(x=>x>=3),flush=cards.length>=4&&Object.values(cards.reduce((a,c)=>(a[c.s]=(a[c.s]||0)+1,a),{})).some(x=>x>=4);
 const ranks=[...new Set(cards.map(c=>c.r))].sort((a,b)=>a-b),straight=ranks.length>=4&&ranks.some((r,i)=>ranks.slice(i,i+4).every((x,j)=>x===r+j)||(r===2&&ranks.includes(14)&&ranks.includes(5)&&ranks.includes(4)));
 if(made)return{made:made.name,hint:made.name===CATS[6]||made.name===CATS[7]||made.name===CATS[8]?'Сильная комбинация — можно повышать и добирать банк.':made.name===CATS[3]||made.name===CATS[4]||made.name===CATS[5]?'Хорошая готовая комбинация — играй уверенно, но следи за повышениями.':'Готовая комбинация — оцени ставку соперника перед продолжением.'};
 if(trip)return{made:'Тройка',hint:'Есть шанс усилиться до фулл-хауса или каре — можно играть агрессивнее.'};
 if(pair>=2)return{made:'Две пары',hint:'Хорошая основа — обычно можно продолжать, но опасайся флеша и стрита.'};
 if(pair===1)return{made:'Пара',hint:'Пара уже собрана. Небольшой колл или чек часто безопаснее большого рейза.'};
 if(flush||straight)return{made:flush&&straight?'Стрит-флеш-дро':flush?'Флеш-дро':'Стрит-дро',hint:'Комбинация ещё не готова: можно продолжать, если цена следующей карты невысока.'};
 return{made:'Старшая карта',hint:cards.length<5?'Префлоп: оцени карманную пару, старшие карты и одинаковую масть.':'Сильной комбинации нет — чек или осторожный колл.'};
}
const alive=g=>g.order.filter(id=>!g.folded.includes(id));
const after=(g,id,ok)=>{const n=g.order.length,i=g.order.indexOf(id);for(let k=1;k<=n;k++){const x=g.order[(i+k)%n];if(ok(x))return x}return null};
const put=(g,id,a)=>{a=Math.min(a,g.stack[id]);g.stack[id]-=a;g.in[id]+=a;g.total[id]+=a};

export function startPoker(R,push){
 clearTimeout(R.pt);const cfg={...R.cfg,sec:Number(R.cfg.sec)||30,bet:Number(R.cfg.bet)||50},bb=cfg.bet,order=R.players.map(p=>p.id);
 R.ps=R.ps||{};order.forEach(id=>{if(R.ps[id]===undefined)R.ps[id]=bb*100});
 if(order.filter(id=>R.ps[id]>0).length<2)order.forEach(id=>R.ps[id]=bb*100);
 const seats=order.filter(id=>R.ps[id]>0);
 const prev=order.indexOf(R.btn);let btn;for(let k=1;k<=order.length;k++){btn=order[(prev+k)%order.length];if(seats.includes(btn))break}R.btn=btn;
 const deck=[];for(let s=0;s<4;s++)for(let r=2;r<15;r++)deck.push({r,s});
 for(let i=51;i>0;i--){const j=crypto.randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 const zero=()=>Object.fromEntries(seats.map(id=>[id,0]));
 const g=R.g={type:'poker',hand:R.hand=(R.hand||0)+1,cfg,order:seats,stack:R.ps,names:Object.fromEntries(R.players.map(p=>[p.id,p.name])),btn,deck,board:[],
  hole:Object.fromEntries(seats.map(id=>[id,[deck.pop(),deck.pop()]])),in:zero(),total:zero(),folded:[],acted:[],last:{},cur:bb,raise:bb,street:0,turn:null,over:false,show:false,wins:{},made:{},champ:null};
 const nx=id=>after(g,id,()=>true);
 g.sb=seats.length===2?btn:nx(btn);g.bb=nx(g.sb);put(g,g.sb,bb/2);put(g,g.bb,bb);g.last[g.sb]='SB';g.last[g.bb]='BB';
 step(R,g.bb,push)}

function step(R,from,push){const g=R.g;clearTimeout(R.pt);g.turn=null;
 if(alive(g).length<2)return finish(R);
 const can=alive(g).filter(id=>g.stack[id]>0);
 const need=id=>can.includes(id)&&(g.in[id]<g.cur||!g.acted.includes(id)&&can.length>1);
 g.turn=after(g,from,need);
 if(g.turn){const ms=(Number(g.cfg.sec)||30)*1000;g.until=Date.now()+ms;
  R.pt=setTimeout(()=>{if(R.g===g){actPoker(R,g.turn,{t:g.in[g.turn]<g.cur?'fold':'check'},push);push(R)}},ms);return}
 R.pt=setTimeout(()=>{if(R.g!==g)return;
  if(g.street===3)finish(R);
  else{g.street++;g.deck.pop();for(let i=g.street===1?3:1;i;i--)g.board.push(g.deck.pop());
   g.order.forEach(id=>g.in[id]=0);g.cur=0;g.raise=g.cfg.bet;g.acted=[];g.last={};
   if(can.length<2)g.show=true;step(R,g.btn,push)}
  push(R)},1100)}

export function actPoker(R,me,m,push){const g=R.g;if(!g||g.over||g.turn!==me)return;
 const owe=g.cur-g.in[me],max=g.in[me]+g.stack[me];
 if(m.t==='fold'){g.folded.push(me);g.last[me]='Фолд'}
 else if(m.t==='check'){if(owe>0)return;g.last[me]='Чек'}
 else if(m.t==='call'){if(owe<=0)return;put(g,me,owe);g.last[me]=g.stack[me]?'Колл':'Олл-ин'}
 else if(m.t==='raise'){const to=Math.min(Math.floor(+m.to)||0,max);
  // неполный олл-ин не открывает торги заново
  if(to<=g.cur||g.acted.includes(me)||to<g.cur+g.raise&&to!==max)return;
  if(to-g.cur>=g.raise){g.raise=to-g.cur;g.acted=[]}
  put(g,me,to-g.in[me]);g.last[me]=!g.stack[me]?'Олл-ин':g.cur?'Рейз':'Бет';g.cur=to}
 else return;
 g.acted.push(me);step(R,me,push)}

function finish(R){const g=R.g,live=alive(g);g.over=true;g.turn=null;
 g.show=true;g.order.forEach(id=>g.made[id]=best([...g.hole[id],...g.board])||{name:'Старшая карта',hand:[]});
 const levels=[...new Set(live.map(id=>g.total[id]))].sort((a,b)=>a-b);let prev=0;
 levels.forEach((L,i)=>{const top=i===levels.length-1?Infinity:L;
  const parts=g.order.filter(id=>g.total[id]>prev),pot=parts.reduce((s,id)=>s+Math.min(g.total[id],top)-prev,0);
  const el=live.filter(id=>g.total[id]>=L);
  if(parts.length===1)g.stack[parts[0]]+=pot; // возврат неуравненной ставки
  else{const hi=Math.max(...el.map(id=>g.made[id]?.v||0)),w=el.filter(id=>(g.made[id]?.v||0)===hi);
   let x=after(g,g.btn,id=>w.includes(id));
   for(let k=0;k<w.length;k++){const a=Math.floor(pot/w.length)+(k<pot%w.length?1:0);g.stack[x]+=a;g.wins[x]=(g.wins[x]||0)+a;x=after(g,x,id=>w.includes(id))}}
  prev=L});
 const rich=g.order.filter(id=>g.stack[id]>0);if(rich.length===1)g.champ=rich[0]}

export function viewPoker(R,me){const g=R.g,open=id=>id===me||g.over||g.show&&!g.folded.includes(id);
 const map=f=>Object.fromEntries(g.order.map(id=>[id,f(id)]));
 return{type:'poker',hand:g.hand,cfg:g.cfg,order:g.order,names:g.names,btn:g.btn,sb:g.sb,bb:g.bb,board:g.board,street:g.street,turn:g.turn,over:g.over,champ:g.champ,
  left:g.turn?Math.max(0,g.until-Date.now()):0,stack:map(id=>g.stack[id]),in:map(id=>g.in[id]),pot:g.order.reduce((s,id)=>s+g.total[id],0),
  hole:map(id=>open(id)?g.hole[id]:[null,null]),folded:g.folded,last:g.last,wins:g.wins,cur:g.cur,minTo:g.cur+g.raise,canRaise:!g.acted.includes(me),
  made:map(id=>g.made[id]?.name||g.made[id]),win5:g.over?Object.keys(g.wins).flatMap(id=>g.made[id]?.hand||[]):[],my:g.hole[me]?best([...g.hole[me],...g.board])?.name:null,myHint:g.hole[me]?comboHint([...g.hole[me],...g.board]):null}}

function botRead(hole,board){
 const all=[...hole,...board],made=best(all),counts={};all.forEach(c=>counts[c.r]=(counts[c.r]||0)+1);
 const pairs=Object.entries(counts).filter(([,n])=>n>=2).map(([r])=>+r).sort((a,b)=>b-a);
 const pocket=hole[0].r===hole[1].r, boardRanks=new Set(board.map(c=>c.r));
 const pairFromHand=pairs.some(r=>hole.some(c=>c.r===r));
 const suits={};all.forEach(c=>suits[c.s]=(suits[c.s]||0)+1);
 const flushDraw=Object.values(suits).some(n=>n>=4)&&!made?.name?.includes('Р¤Р»РµС€');
 const ranks=[...new Set(all.map(c=>c.r))].sort((a,b)=>a-b),straightDraw=ranks.some((r,i)=>ranks.slice(i,i+4).length===4&&ranks.slice(i,i+4).every((x,j)=>x===r+j))||(ranks.includes(14)&&[2,3,4,5].every(r=>ranks.includes(r)));
 let strength=.18,cat=made?Math.floor(made.v/15**5):0;
 if(cat)strength=[.16,.48,.64,.78,.87,.91,.97,.99,1][cat];
 else if(pocket)strength=hole[0].r>=12?.72:hole[0].r>=10?.64:hole[0].r>=7?.56:.43;
 else {const hi=Math.max(hole[0].r,hole[1].r),gap=Math.abs(hole[0].r-hole[1].r);strength=(hi>=14?.48:hi>=12?.38:hi>=10?.29:.2)+(hole[0].s===hole[1].s?.08:0)+(gap<=2?.08:0)}
 if(cat===1){const pairRank=pairs[0]||0,top=Math.max(...board.map(c=>c.r),0);if(pairFromHand)strength+=(pairRank>=top?.14:.03);else strength-=.12}
 if(flushDraw)strength+=.13;if(straightDraw)strength+=.11;
 if(board.length>=3&&boardRanks.size<board.length)strength-=.03;
 return{made,cat,pocket,pairFromHand,flushDraw,straightDraw,strength:Math.min(1,strength)}
}

export function botPoker(R,push){const g=R.g,id=g?.turn,p=R.players.find(x=>x.id===id);
 if(!p?.bot||R.botTimer)return;
 R.botTimer=setTimeout(()=>{R.botTimer=null;if(R.g!==g||g.turn!==id)return push(R);
  const read=botRead(g.hole[id],g.board),s=read.strength+(Math.random()-.5)*(p.diff==='easy'?.14:p.diff==='hard'?.035:.07);
  const owe=Math.max(0,g.cur-g.in[id]),pot=g.order.reduce((t,x)=>t+g.total[x],0),price=owe/Math.max(1,pot+owe),canRaise=!g.acted.includes(id),max=g.in[id]+g.stack[id];
  const strong=read.cat>=2||read.strength>=.76,goodPair=read.pocket||(read.cat===1&&read.pairFromHand),draw=read.flushDraw||read.straightDraw;
  if(!owe){
   if(canRaise&&strong){const to=Math.min(max,g.cur+Math.max(g.raise,Math.floor(Math.max(pot,g.cfg.bet)*.55)));if(to>g.cur)actPoker(R,id,{t:'raise',to},push);else actPoker(R,id,{t:'check'},push)}
   else actPoker(R,id,{t:'check'},push);
  }else{
   const foldLine=.42+price*.75-(goodPair?.16:0)-(draw?.09:0)-(p.diff==='hard'?.06:0)+(p.diff==='easy'?.07:0);
   if(canRaise&&strong&&s>.88&&price<.28){const to=Math.min(max,g.cur+Math.max(g.raise,Math.floor(Math.max(pot,g.cfg.bet)*.5)));if(to>g.cur){actPoker(R,id,{t:'raise',to},push);push(R);return botPoker(R,push)}}
   actPoker(R,id,{t:s>=foldLine?'call':'fold'},push);
  }
  push(R);botPoker(R,push)},900)}
