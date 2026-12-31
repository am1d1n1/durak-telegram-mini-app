import http from 'http';import fs from 'fs';import crypto from 'crypto';import path from 'path';
import {fileURLToPath} from 'url';import {startPoker,actPoker,viewPoker,botPoker} from './poker.js';import {WebSocketServer} from 'ws';import {Bot,InlineKeyboard} from 'grammy';
const dir=path.dirname(fileURLToPath(import.meta.url));
try{process.loadEnvFile(path.join(dir,'.env'))}catch{}
const E=process.env;
const base=E.APP_SHORT?`https://t.me/${E.BOT_USERNAME}/${E.APP_SHORT}`:`https://t.me/${E.BOT_USERNAME}`;
const assetsDir=path.join(dir,'assets');
const pagesDir=path.join(dir,'pages');
// ---------- Discord Activity ----------
const DC_ID=E.DISCORD_CLIENT_ID||'',DC_SECRET=E.DISCORD_CLIENT_SECRET||'';
const DC_REDIRECT=E.DISCORD_REDIRECT_URI||'https://durak-telegram-mini-app.onrender.com';
const sessKey=crypto.createHash('sha256').update('durak-session|'+(DC_SECRET||crypto.randomBytes(32).toString('hex'))).digest();
const mac=s=>crypto.createHmac('sha256',sessKey).update(s).digest('base64url');
const sign=o=>{const b=Buffer.from(JSON.stringify(o)).toString('base64url');return b+'.'+mac(b)};
function unsign(t){try{const[b,h]=String(t).split('.'),x=Buffer.from(mac(b)),y=Buffer.from(h);
 if(x.length!==y.length||!crypto.timingSafeEqual(x,y))return null;const o=JSON.parse(Buffer.from(b,'base64url'));return o.exp>Date.now()?o:null}catch{return null}}
const json=(r,code,o)=>{r.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});r.end(JSON.stringify(o))};
function token(q,r){let body='';q.on('data',c=>{body+=c;if(body.length>4096)q.destroy()});q.on('end',async()=>{try{
 const{code}=JSON.parse(body);if(!DC_ID||!DC_SECRET)return json(r,500,{error:'discord is not configured'});
 const t=await(await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({client_id:DC_ID,client_secret:DC_SECRET,grant_type:'authorization_code',code:String(code),redirect_uri:DC_REDIRECT})})).json();
 if(!t.access_token){console.error('discord oauth:',t.error,t.error_description);return json(r,401,{error:t.error||'bad code'})}
 const u=await(await fetch('https://discord.com/api/users/@me',{headers:{authorization:'Bearer '+t.access_token}})).json();
 if(!u.id)return json(r,401,{error:'no user'});
 const name=String(u.global_name||u.username).slice(0,24),photo=u.avatar?`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`:`https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id)>>22n)%6n)}.png`;
 json(r,200,{access_token:t.access_token,name,photo,session:sign({id:'d'+u.id,name,photo,exp:Date.now()+43200000})})
}catch(e){console.error('discord token:',e.message);json(r,400,{error:'bad request'})}})}

const srv=http.createServer((q,r)=>{let u,rel;try{u=new URL(q.url||'/','http://localhost').pathname;rel=decodeURIComponent(u).replace(/^\/+/,'')}catch{r.writeHead(400);return r.end()}
if(u==='/api/config')return json(r,200,{clientId:DC_ID,redirectUri:DC_REDIRECT});
if(u==='/api/token'&&q.method==='POST')return token(q,r);
if(u==='/terms'||u==='/terms.html'||u==='/privacy'||u==='/privacy.html'){
 const name=u.startsWith('/privacy')?'privacy.html':'terms.html';
 const file=path.join(pagesDir,name);
 try{r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'public,max-age=3600'});return r.end(fs.readFileSync(file))}
 catch{r.writeHead(404);return r.end('Not found')}
}
const file=path.resolve(dir,rel);if(rel.startsWith('assets/')&&file.startsWith(assetsDir)){const ext=path.extname(file).toLowerCase(),type={'.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.css':'text/css','.js':'text/javascript'}[ext]||'application/octet-stream';fs.readFile(file,(e,data)=>{if(e){r.writeHead(404);return r.end('Not found')}r.writeHead(200,{'content-type':type,'cache-control':'public,max-age=604800'});r.end(data)})}else{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(fs.readFileSync(path.join(dir,'index.html')))}});
const wss=new WebSocketServer({server:srv,maxPayload:4096}),rooms=new Map();
setInterval(()=>wss.clients.forEach(c=>c.readyState===1&&c.ping()),30000); // чтобы прокси не рвали тихие соединения
srv.listen(E.PORT||3000,()=>console.log('http://localhost:'+(E.PORT||3000)));

function auth(d){try{const p=new URLSearchParams(d),h=p.get('hash');p.delete('hash');
 const s=[...p].map(([k,v])=>`${k}=${v}`).sort().join('\n');
 const key=crypto.createHmac('sha256','WebAppData').update(E.BOT_TOKEN).digest();
 if(crypto.createHmac('sha256',key).update(s).digest('hex')!==h)return null;
 const u=JSON.parse(p.get('user'));return{id:'t'+u.id,name:u.first_name,photo:u.photo_url||''}}catch{return null}}

// ---------- игровая логика ----------
const EMOJIS=['❤️','😂','👍','😮','😡','👏','🤡','🔥','😭','🥶'],PHRASES=['Ну давай!','Красиво!','Я думаю…','Быстрее!','Не повезло','Это был блеф','GG'];
const key=k=>k.r+'-'+k.s;
const mk=n=>{const d=[];for(let s=0;s<4;s++)for(let r=n===36?6:2;r<15;r++)d.push({r,s});return d};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const nextOf=(g,id)=>{const n=g.order.length,i=g.order.indexOf(id);for(let k=1;k<=n;k++){const x=g.order[(i+k)%n];if(!g.out.includes(x))return x}};
const ranks=g=>new Set(g.table.flatMap(t=>t.d?[t.a.r,t.d.r]:[t.a.r]));
const beats=(a,d,t)=>d.s===a.s?d.r>a.r:d.s===t;
function canAdd(g,id,k){
 if(g.over||g.finishing||g.out.includes(id)||id===g.def)return false;
 if(!g.table.length)return id===g.att;
 if(g.table.length>=g.limit)return false;
 if(g.cfg.thr==='nb'&&id!==g.att&&id!==nextOf(g,g.def))return false;
 return ranks(g).has(k.r)}
function trOK(g,k){const nd=nextOf(g,g.def);
 return g.cfg.tr&&!g.taking&&g.table.length>0&&g.table.every(t=>!t.d&&t.a.r===k.r)&&nd!==g.def&&g.hands[nd].length>g.table.length}
const isDone=(g,id)=>g.passed.includes(id)||!g.hands[id].some(k=>canAdd(g,id,k));
function newRound(g){g.def=nextOf(g,g.att);g.table=[];g.passed=[];g.taking=false;g.limit=Math.min(6,g.hands[g.def].length)}
function start(R){
 const c=R.cfg,deck=shuffle(mk(c.deck)),order=shuffle(R.players.map(p=>p.id)),hands={};
 order.forEach(i=>hands[i]=[]);
 for(let i=0;i<6;i++)order.forEach(id=>hands[id].push(deck.pop()));
 const trump=(deck[0]||hands[order[0]][0]).s;let att=order[Math.random()*order.length|0],best=99;
 order.forEach(id=>hands[id].forEach(k=>{if(k.s===trump&&k.r<best){best=k.r;att=id}}));
 const g=R.g={cfg:{...c},deck,trump,hands,order,out:[],att,def:null,table:[],passed:[],taking:false,over:false,loser:null,discard:0,limit:6};
 R.bets={};newRound(g)}
function recordScore(R){const g=R.g,sc=R.score=R.score||{},nm=id=>R.players.find(p=>p.id===id)?.name||'?';
 g.order.forEach(id=>{const x=sc[id]=sc[id]||{name:nm(id),fool:0,first:0,games:0,guess:0};x.name=nm(id);x.games++});
 if(g.loser&&sc[g.loser])sc[g.loser].fool++;
 if(g.out[0]&&sc[g.out[0]])sc[g.out[0]].first++;
 Object.entries(R.bets||{}).forEach(([id,t])=>{if(g.loser&&t===g.loser&&sc[id])sc[id].guess++})}
function endRound(R,took){
 const g=R.g,d=g.def;
 if(took)g.table.forEach(t=>{g.hands[d].push(t.a);t.d&&g.hands[d].push(t.d)});else g.discard+=g.table.length*2;
 const i0=g.order.indexOf(g.att),n=g.order.length;
 const seq=g.order.map((_,k)=>g.order[(i0+k)%n]).filter(x=>x!==d);seq.push(d);
 seq.forEach(id=>{if(g.out.includes(id))return;while(g.hands[id].length<6&&g.deck.length)g.hands[id].push(g.deck.pop())});
 if(!g.deck.length)g.order.forEach(id=>{if(!g.out.includes(id)&&!g.hands[id].length)g.out.push(id)});
 const left=g.order.filter(id=>!g.out.includes(id));
 if(left.length<=1){g.over=true;g.loser=left[0]||null;g.table=[];recordScore(R);return}
 g.att=(took||g.out.includes(d))?nextOf(g,d):d;newRound(g)}
function check(R){
 const g=R.g;if(!g.table.length)return;
 if(g.finishing)return;
 const und=g.table.filter(t=>!t.d).length;
 if(und){clearTimeout(R.passTimer);R.passTimer=null}
 const eligible=g.order.filter(id=>!g.out.includes(id)&&id!==g.def);
 const canMove=id=>(g.hands[id]||[]).some(k=>canAdd(g,id,k));
 const done=eligible.every(id=>g.passed.includes(id)||!canMove(id));
 const finish=(delay,noMoves=false)=>{if(g.finishing)return;clearTimeout(R.takeTimer);clearTimeout(R.passTimer);R.takeTimer=null;R.passTimer=null;g.finishing=true;push(R);R.finishTimer=setTimeout(()=>{if(R.g===g){g.finishing=false;endRound(R,g.taking);push(R);botStep(R)}},delay)};
 if(g.taking){
  if(done)finish(eligible.length&&!eligible.some(canMove)?3000:2000,true);
  else if(!R.takeTimer)R.takeTimer=setTimeout(()=>{if(R.g===g&&!g.finishing){g.passed=[...new Set([...g.passed,...eligible])];check(R)}},30000);
 }else if(!und){
  if(done)finish(2000);
  else if(!R.passTimer)R.passTimer=setTimeout(()=>{if(R.g===g&&!g.finishing){g.passed=[...new Set([...g.passed,...eligible])];check(R)}},30000);
 }
}

const botNames=['Коля Козырь','Валера Бито','Гена Подкидной','Лёша Туз','Саня Рубашка','Дядя Козырь','Профессор Пас','Шулер','Карточный Кот','Мистер Отбой','Лорд Валет','Капитан Козырь','Вжух','Ботяра','Дон Карточный','Случайный Тип'];
const botOf=R=>{const g=R.g;if(!g||g.type)return null;const und=g.table.some(t=>!t.d),eligible=R.players.filter(p=>p.bot&&!g.out.includes(p.id)&&!g.passed.includes(p.id));
 return eligible.find(p=>!g.taking&&p.id===g.def&&und)||eligible.find(p=>p.id===g.att)||eligible.find(p=>p.id!==g.def)};
const botPick=(cards,g,diff,defense=false)=>{if(!cards.length)return null;if(diff==='easy')return cards[Math.random()*cards.length|0];
 return [...cards].sort((a,b)=>{const at=a.s===g.trump,bt=b.s===g.trump;return defense?(at-bt||a.r-b.r):(at-bt||b.r-a.r)})[0]};
function botStep(R){if(R.g?.type==='poker')return botPoker(R,push);const b=botOf(R),g=R.g;if(!b||!g||g.over||R.botTimer)return;const d=b.diff||'normal';
 R.botTimer=setTimeout(()=>{R.botTimer=null;const hand=g.hands[b.id]||[],und=g.table.filter(t=>!t.d);
  if(g.def===b.id&&!g.taking){
   if(R.cfg.tr){const tr=hand.filter(k=>trOK(g,k));if(d==='hard'&&tr.length){const k=botPick(tr,g,d);const nd=nextOf(g,b.id);if(k&&nd&&g.hands[nd].length>g.table.length){hand.splice(hand.indexOf(k),1);g.table.push({a:k});g.att=b.id;g.def=nd;g.passed=[];g.limit=Math.min(6,g.hands[nd].length);push(R);return botStep(R)}}}
   if(und.length){const target=und[0].a,cards=hand.filter(k=>beats(target,k,g.trump));const k=botPick(cards,g,d,true);
    if(k){hand.splice(hand.indexOf(k),1);und[0].d=k;check(R)}else{g.taking=true;check(R)}}
  }else if(g.att===b.id){
   const cards=hand.filter(k=>canAdd(g,b.id,k));const k=botPick(cards,g,d);
   if(k){hand.splice(hand.indexOf(k),1);g.table.push({a:k});check(R)}else if(g.table.length){g.passed.push(b.id);check(R)}
  }else if(g.table.length&&!g.passed.includes(b.id)){
   const cards=hand.filter(k=>canAdd(g,b.id,k));const k=botPick(cards,g,d);
   if(k){hand.splice(hand.indexOf(k),1);g.table.push({a:k});check(R)}else{g.passed.push(b.id);check(R)}
  }
  push(R);botStep(R)
 },d==='easy'?900:d==='hard'?650:780)}

// ---------- 21 (очко) ----------
const val21=(h,n)=>{let s=0,a=0;for(const k of h){if(k.r===14){a++;s+=11}else s+=k.r>10?(n===36?k.r-9:10):k.r}if(n===52)while(s>21&&a){s-=10;a--}return s};
const gold=(g,h)=>g.cfg.gold&&h.length===2&&h.every(k=>k.r===14);
const rate=(g,id)=>{const h=g.hands[id];if(gold(g,h))return 22;const s=val21(h,g.cfg.deck);return s>21?0:s};
const draw=g=>{if(!g.deck.length)g.deck=shuffle(mk(g.cfg.deck));return g.deck.pop()};
function finish21(R){const g=R.g,sc=R.score21=R.score21||{};g.over=true;g.turn=null;
 if(g.cfg.mode==='bj'){const nat=h=>h.length===2&&val21(h,52)===21;
  if(g.order.some(id=>val21(g.hands[id],52)<=21&&!nat(g.hands[id])))while(val21(g.dealer,52)<17)g.dealer.push(draw(g));
  const d=val21(g.dealer,52),dn=nat(g.dealer);
  g.order.forEach(id=>{const v=val21(g.hands[id],52),n=nat(g.hands[id]),b=g.bets[id];
   const r=v>21?'lose':n&&!dn?'bj':dn&&!n?'lose':d>21||v>d?'win':v<d?'lose':'push';
   g.res[id]=r;g.delta[id]=r==='bj'?Math.floor(b*1.5):r==='win'?b:r==='lose'?-b:0;R.chips[id]+=g.delta[id]});
  g.winners=g.order.filter(id=>g.res[id]==='win'||g.res[id]==='bj')}
 else{const best=Math.max(...g.order.map(id=>rate(g,id)));g.winners=best?g.order.filter(id=>rate(g,id)===best):[];
  if(g.cfg.target&&g.winners.length===1){const w=g.winners[0];R.series[w]=(R.series[w]||0)+1;if(R.series[w]>=g.cfg.target)g.champ=w}}
 g.order.forEach(id=>{const x=sc[id]=sc[id]||{win:0,games:0};x.name=g.names[id];x.games++;if(g.winners.includes(id))x.win++})}
function turn21(R){const g=R.g;clearTimeout(R.t21);
 g.turn=g.order.find(id=>!g.done.includes(id))||null;
 if(!g.turn)return finish21(R);
 const ms=g.cfg.sec*1000;g.until=Date.now()+ms;R.t21=setTimeout(()=>{if(R.g===g&&!g.over){g.done.push(g.turn);turn21(R);push(R)}},ms)}
function start21(R){const c={...R.cfg};if(c.mode==='bj')c.deck=52;
 if(c.mode==='bj'||!c.target||R.g?.champ||!R.g)R.series={};
 const deck=shuffle(mk(c.deck)),order=shuffle(R.players.map(p=>p.id)),hands={},bets={};R.chips=R.chips||{};
 order.forEach(id=>{hands[id]=[deck.pop(),deck.pop()];if(!(R.chips[id]>=c.bet))R.chips[id]=1000;bets[id]=c.bet});
 const g=R.g={type:'21',round:R.round=(R.round||0)+1,cfg:c,deck,order,hands,bets,dealer:c.mode==='bj'?[deck.pop(),deck.pop()]:[],res:{},delta:{},champ:null,names:Object.fromEntries(R.players.map(p=>[p.id,p.name])),done:[],over:false,winners:[],turn:null};
 g.done=c.mode==='bj'&&val21(g.dealer,52)===21?[...order]:order.filter(id=>rate(g,id)>=21);turn21(R)}
function act21(R,me,t){const g=R.g;if(g.over||g.turn!==me)return;const h=g.hands[me];
 if(t==='double'){if(g.cfg.mode!=='bj'||h.length!==2||R.chips[me]<g.bets[me]*2)return;g.bets[me]*=2;h.push(draw(g));g.done.push(me)}
 else if(t==='hit'){h.push(draw(g));if(val21(h,g.cfg.deck)>=21)g.done.push(me)}
 else g.done.push(me);turn21(R)}
function view21(R,me){const g=R.g,bj=g.cfg.mode==='bj',all=id=>g.over||id===me||bj||g.cfg.open;
 const map=f=>Object.fromEntries(g.order.map(id=>[id,f(id)]));
 return{type:'21',round:g.round,cfg:g.cfg,order:g.order,names:g.names,turn:g.turn,over:g.over,winners:g.winners,done:g.done,deck:g.deck.length,left:g.over?0:Math.max(0,g.until-Date.now()),
  hands:map(id=>all(id)?g.hands[id]:g.hands[id].map(()=>null)),pts:map(id=>all(id)?val21(g.hands[id],g.cfg.deck):null),gold:g.order.filter(id=>!bj&&all(id)&&gold(g,g.hands[id])),
  dealer:g.over?g.dealer:g.dealer.map((c,i)=>i?null:c),dpts:bj&&g.over?val21(g.dealer,52):null,res:g.res,delta:g.delta,bets:g.bets,chips:R.chips,series:R.series,champ:g.champ}}

function view(R,me){
 const v={base,me,room:R.id,spectator:!R.players.some(p=>p.id===me),watching:R.spec?.size||0,lobby:{players:R.players.map(p=>({id:p.id,name:p.name,photo:p.photo||'',back:p.back===undefined?0:p.back,on:!!p.ws||!!p.bot,bot:!!p.bot})),host:R.host,botRoom:!!R.botRoom,cfg:R.cfg},score:R.score||{},score21:R.score21||{},reaction:R.reaction?{...R.reaction,age:Date.now()-R.reaction.ts}:null};
 const g=R.g;if(!g)return v;if(g.type==='poker'){v.g=viewPoker(R,me);return v}if(g.type==='21'){v.g=view21(R,me);return v}v.bets=g.over?(R.bets||{}):{[me]:R.bets?.[me]};const hand=g.hands[me]||[];
 v.g={cfg:g.cfg,trump:g.trump,tc:g.deck.length?g.deck[0]:null,deck:g.deck.length,discard:g.discard,order:g.order,
  cnt:Object.fromEntries(g.order.map(i=>[i,g.hands[i].length])),out:g.out,att:g.att,def:g.def,table:g.table,
  taking:g.taking,finishing:!!g.finishing,passed:g.passed,over:g.over,loser:g.loser,hand,
  th:hand.filter(k=>canAdd(g,me,k)).map(key),tr:me===g.def?hand.filter(k=>trOK(g,k)).map(key):[]};
 return v}
const push=R=>[...R.players,...(R.spec?.values()||[])].forEach(p=>p.ws&&p.ws.readyState===1&&p.ws.send(JSON.stringify(view(R,p.id))));
const maxFor=R=>R.cfg.game==='poker'?8:R.botRoom&&R.cfg.game!=='21'?(R.cfg.deck===36?6:8):6;
// зрители садятся за стол, когда освобождается место
const seat=R=>{for(const[id,s]of R.spec||[]){if(R.players.length>=maxFor(R))break;R.spec.delete(id);R.players.push(s)}};

wss.on('connection',ws=>{let R,me;
 const err=e=>ws.send(JSON.stringify({err:e}));
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return;
  if(m.t==='join'){
   let u=m.initData&&E.BOT_TOKEN?auth(m.initData):null;
   const dc=m.session?unsign(m.session):null;if(dc)u=dc;
   if(!u&&m.session)return err('Сессия Discord устарела — перезапусти активность');
   if(!u&&m.discord)return err('Вход через Discord не прошёл. Перезапусти активность');
   if(!u&&E.ALLOW_GUEST)u={id:'g'+String(m.gid).slice(0,20),name:String(m.name||'Гость').slice(0,20)};
   if(!u)return err('Не удалось авторизоваться');
   let id=String(m.room||'x').replace(/[^\w-]/g,'').slice(0,40)||'x';
   // одна активность в голосовом канале = один стол (для игры с ботом — личный)
   if(dc&&(m.voice||m.instance)){const scope=m.voice?`voice:${m.voice}`:`instance:${m.instance}`;id='dc:'+crypto.createHash('sha256').update(scope+(m.bot?'|'+u.id+'|'+m.room:'')).digest('hex').slice(0,30)}
   R=rooms.get(id);if(!R){R={id,players:[],host:u.id,cfg:{deck:[36,52].includes(+m.deck)?+m.deck:36,tr:false,thr:'all',game:m.game==='poker'?'poker':m.game==='21'&&!m.bot?'21':'durak',open:false,gold:true,mode:'ochko',sec:30,target:0,bet:50},g:null,botRoom:!!m.bot,botDiff:['easy','normal','hard'].includes(m.diff)?m.diff:'normal'};rooms.set(id,R)}
   if(m.bot&&!R.botRoom)return err('Комната уже создана без бота');
   if(!!m.bot!==!!R.botRoom)return err(R.botRoom?'Это сохранённая bot-комната. Нажми «Продолжить игру».':'Это обычная комната без бота.');
   if(R.botRoom&&(!R.host||String(R.host).startsWith('bot')))R.host=u.id;
   if(R.botRoom&&!R.players.some(p=>p.bot)){R.players.push({id:'bot',name:R.botDiff==='easy'?'Бот · Легко':R.botDiff==='hard'?'Бот · Сложно':'Бот · Нормально',bot:true,diff:R.botDiff})}
   if(!R.botRoom&&!R.g&&!R.players.length)R.cfg.game=['21','poker'].includes(m.game)?m.game:'durak';
   let p=R.players.find(x=>x.id===u.id);
   if(!p){if(R.botRoom&&R.players.some(x=>!x.bot)){R=null;return err('Это чужой стол с ботами')}
    if(R.g||R.players.length>=maxFor(R)){R.spec=R.spec||new Map();R.spec.set(u.id,{id:u.id,name:u.name,photo:u.photo||'',back:0,ws});me=u.id;return push(R)}
    p={id:u.id,name:u.name,photo:u.photo||''};R.players.push(p)}
   p.ws=ws;p.name=u.name;p.photo=u.photo||p.photo||'';p.back=Number.isInteger(+m.back)&&+m.back>=0&&+m.back<=8?+m.back:0;me=u.id;return push(R)}
  if(!R)return;const g=R.g,p=R.players.find(x=>x.id===me);if(!p&&m.t!=='reaction')return;if(g?.finishing&&!['reaction','bet','abort'].includes(m.t)){push(R);return}
  const card=()=>g?.hands[me]?.find(x=>x.r===m.c?.r&&x.s===m.c?.s);
  const drop=k=>g.hands[me].splice(g.hands[me].indexOf(k),1);
  if(g?.type==='21'&&!['reaction','back','keep','again','hit','stand','double','lobby','abort'].includes(m.t))return;
  if(g?.type==='poker'){if(['fold','check','call','raise'].includes(m.t)){actPoker(R,me,m,push);push(R);return botStep(R)}if(!['reaction','back','keep','again','lobby','abort'].includes(m.t))return}
  switch(m.t){
   case'hit':case'stand':case'double':if(g?.type==='21')act21(R,me,m.t);break;
   case'abort':{const host=R.players.find(x=>x.id===R.host);if(!g||me!==R.host&&host?.ws)break;
     for(const k of['finishTimer','takeTimer','passTimer','botTimer','t21','pt']){clearTimeout(R[k]);R[k]=null}
     if(g.type==='poker'&&!g.over)g.order.forEach(id=>g.stack[id]+=g.total[id]); // ставки возвращаются
     R.g=null;R.players=R.players.filter(x=>x.bot||x.ws);if(!R.players.some(x=>x.id===R.host))R.host=me;seat(R);break}
   case'reaction':{const now=Date.now();R.rl=R.rl||{};if(now-(R.rl[me]||0)<500)break;let e=null,t=null;
     if(EMOJIS.includes(m.e))e=m.e;else if(Number.isInteger(m.p)&&PHRASES[m.p])t=PHRASES[m.p];
     if(e||t){R.rl[me]=now;R.reaction={id:now+'-'+Math.random().toString(36).slice(2,7),emoji:e,text:t,from:me,ts:now}}break}
   case'bet':if(g&&!g.over&&R.players.some(x=>x.id===m.id)){R.bets=R.bets||{};R.bets[me]=m.id}break;
   case'back':p.back=Number.isInteger(+m.b)&&+m.b>=0&&+m.b<=8?+m.b:0;break;
   case'keep':R.keep=true;break;
   case'cfg':if(!g&&me===R.host){if([36,52].includes(m.deck))R.cfg.deck=m.deck;
     if(typeof m.tr==='boolean')R.cfg.tr=m.tr;if(['all','nb'].includes(m.thr))R.cfg.thr=m.thr;
     if(['durak','21','poker'].includes(m.game)&&(!R.botRoom||m.game!=='21'))R.cfg.game=m.game;if(typeof m.open==='boolean')R.cfg.open=m.open;if(typeof m.gold==='boolean')R.cfg.gold=m.gold;
     if(['ochko','bj'].includes(m.mode))R.cfg.mode=m.mode;if([15,30,60].includes(m.sec))R.cfg.sec=m.sec;if([0,3,5].includes(m.target))R.cfg.target=m.target;if([10,50,100].includes(m.bet))R.cfg.bet=m.bet}break;
   case'addbot':if(!g&&R.botRoom&&me===R.host){const max=R.cfg.game==='poker'?8:R.cfg.deck===36?6:8;if(R.players.length>=max)return err('Для этой колоды больше игроков добавить нельзя');const d=['easy','normal','hard'].includes(m.diff)?m.diff:'normal';const used=new Set(R.players.map(x=>x.name));const free=botNames.filter(n=>!used.has(n));const name=free[Math.random()*free.length|0]||`Бот ${R.players.filter(x=>x.bot).length+1}`;R.players.push({id:'bot-'+Math.random().toString(36).slice(2,9),name,bot:true,diff:d})}break;
   case'removebot':if(!g&&R.botRoom&&me===R.host){const b=[...R.players].reverse().find(x=>x.bot);if(b)R.players=R.players.filter(x=>x!==b)}break;
   case'start':if(!g&&me===R.host){const n=R.players.length;
     if(n<2)return err('Нужно минимум 2 игрока');const max=R.cfg.game==='poker'?8:R.botRoom?(R.cfg.deck===36?6:8):6;
     if(n>max)return err(`Для этой колоды максимум ${max} игроков`);if(R.cfg.game==='poker'){startPoker(R,push);botStep(R);break}if(R.cfg.game==='21'){start21(R);break}if(n*6>R.cfg.deck)return err('Слишком много игроков для этой колоды');start(R);botStep(R)}break;
   case'lobby':if(g?.type&&g.over&&me===R.host){R.g=null;seat(R)}break;
   case'again':if(g?.over){const next=!!g.type;if(g.type==='poker'&&me!==R.host)break;if(!next)R.g=null;R.players=R.players.filter(x=>x.bot||x.ws);if(!R.players.some(x=>x.id===R.host))R.host=R.players.find(x=>!x.bot)?.id;seat(R);if(next){if(R.players.length<2)R.g=null;else g.type==='poker'?startPoker(R,push):start21(R)}}break;
   case'attack':{const k=card();if(k&&canAdd(g,me,k)){drop(k);g.table.push({a:k});check(R)}break}
   case'defend':{const k=card(),t=g?.table[m.i];
     if(k&&t&&!t.d&&me===g.def&&!g.taking&&beats(t.a,k,g.trump)){drop(k);t.d=k;check(R)}break}
   case'transfer':{const k=card();if(k&&me===g.def&&trOK(g,k)){const nd=nextOf(g,me);drop(k);g.table.push({a:k});
     g.att=me;g.def=nd;g.passed=[];g.limit=Math.min(6,g.hands[nd].length)}break}
   case'take':if(g&&me===g.def&&!g.taking&&g.table.some(t=>!t.d)){g.taking=true;check(R)}break;
   case'pass':if(g&&me!==g.def&&g.table.length&&!g.passed.includes(me)){g.passed.push(me);check(R)}break}
  push(R);botStep(R)});
 ws.on('close',()=>{if(!R)return;if(R.spec?.get(me)?.ws===ws){R.spec.delete(me);return push(R)}const p=R.players.find(x=>x.id===me);if(!p||p.ws!==ws)return;p.ws=null;
  if(!R.g){R.players=R.players.filter(x=>x!==p);if(R.host===me)seat(R);if(R.host===me||!R.players.some(x=>x.id===R.host))R.host=R.players.find(x=>!x.bot)?.id||R.players[0]?.id}
  if(!R.players.some(x=>x.ws)&&!R.spec?.size){const r=R;setTimeout(()=>{if(!r.players.some(x=>x.ws)&&!r.spec?.size)rooms.delete(r.id)},r.keep?86400000:600000)}
  push(R)})});

// ---------- бот ----------
if(E.BOT_TOKEN){const bot=new Bot(E.BOT_TOKEN);
 bot.command(['durak','start'],ctx=>{
  const priv=ctx.chat.type==='private';
  const kb=priv&&E.WEBAPP_URL?new InlineKeyboard().webApp('Играть',E.WEBAPP_URL)
   :new InlineKeyboard().url('Открыть стол',`${base}?startapp=${ctx.chat.id}`);
  return ctx.reply('Дурак и 21! Жми кнопку — стол этого чата откроется поверх переписки.',{reply_markup:kb})});
 if(E.WEBAPP_URL)bot.api.setChatMenuButton({menu_button:{type:'web_app',text:'Дурак',web_app:{url:E.WEBAPP_URL}}}).catch(()=>{});
 bot.start()}
