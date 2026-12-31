// клиент покера: использует $, S, send, mkCard, flyIn, rectOf из index.html
document.body.insertAdjacentHTML('afterbegin',`<div id="poker" class="scr"><div id="toolbar"><button class="tbtn" data-a="emo" aria-label="Эмоции"></button><button class="tbtn" data-a="cfg" aria-label="Настройки"></button><button class="tbtn" data-a="help" aria-label="Комбинации"></button><button class="tbtn exit-game" data-a="exit" aria-label="Выйти из стола"></button></div>
<div class="ptable"><div class="felt"></div><div class="pmid"><div id="ppot"></div><div id="pboard"></div><div id="pstack"></div></div><div id="pseats"></div></div><div id="pbar"></div><div id="pinfo"></div><div id="pcombo"></div><div id="pacts"></div></div>`);
const POKER_HELP=`<h3>Комбинации в покере</h3><p class="help-intro">Собери лучшую комбинацию из пяти карт. Сверху — самая сильная.</p><div class="combo-help">
<div class="combo-row"><div class="demo-cards red"><i>10♥</i><i>J♥</i><i>Q♥</i><i>K♥</i><i>A♥</i></div><b>Роял-флеш</b><span>10, валет, дама, король и туз одной масти.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>5♠</i><i>6♠</i><i>7♠</i><i>8♠</i><i>9♠</i></div><b>Стрит-флеш</b><span>Пять карт подряд одной масти.</span></div>
<div class="combo-row"><div class="demo-cards"><i>♣K</i><i>♦K</i><i>♥K</i><i>♠K</i><i>♦2</i></div><b>Каре</b><span>Четыре карты одного достоинства.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>♥A</i><i>♠A</i><i>♦A</i><i>♣7</i><i>♦7</i></div><b>Фулл-хаус</b><span>Тройка и пара одновременно.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>♥2</i><i>♥6</i><i>♥9</i><i>♥J</i><i>♥K</i></div><b>Флеш</b><span>Пять карт одной масти, не обязательно подряд.</span></div>
<div class="combo-row"><div class="demo-cards"><i>♣4</i><i>♦5</i><i>♥6</i><i>♠7</i><i>♣8</i></div><b>Стрит</b><span>Пять карт подряд разных мастей.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>♠Q</i><i>♥Q</i><i>♦Q</i><i>♣4</i><i>♦9</i></div><b>Тройка</b><span>Три карты одного достоинства.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>♠A</i><i>♥A</i><i>♣8</i><i>♦8</i><i>♥3</i></div><b>Две пары</b><span>Две разные пары и пятая карта.</span></div>
<div class="combo-row"><div class="demo-cards red"><i>♠10</i><i>♥10</i><i>♣A</i><i>♦7</i><i>♥2</i></div><b>Пара</b><span>Две карты одного достоинства.</span></div>
<div class="combo-row"><div class="demo-cards"><i>♠A</i><i>♥J</i><i>♣8</i><i>♦5</i><i>♣2</i></div><b>Старшая карта</b><span>Комбинации нет — играет самая высокая карта.</span></div></div>`;
$('#poker #toolbar').onclick=e=>{const a=e.target.dataset.a;if(a==='emo')$('#emotion-button').click();if(a==='cfg')openSettings();if(a==='help')modal(POKER_HELP);if(a==='exit')exitTable()};
let PK=null,pkTimer=null;
const chipsHTML=v=>{let h='';for(const[d,c]of[[1000,'#d4a017'],[500,'#7b2fbf'],[100,'#222'],[25,'#178a45'],[5,'#d32f2f'],[1,'#3567c9']]){let n=Math.min(6,Math.floor(v/d));v%=d;if(n)h+=`<div class="pile">${`<i class="chip" style="--c:${c}"></i>`.repeat(n)}</div>`}return h};
function chipFly(a,b,n=4,delay=0){if(RM||!a||!b)return;const p=rectOf(a),q=rectOf(b);
 for(let i=0;i<n;i++){const e=document.createElement('i');e.className='chip fly';e.style.cssText=`--c:${['#d32f2f','#178a45','#222','#d4a017'][i%4]};left:${p.cx-10}px;top:${p.cy-10}px`;document.body.appendChild(e);
  const dx=q.cx-p.cx,dy=q.cy-p.cy;e.animate([{transform:'none'},{transform:`translate(${dx/2}px,${dy/2-40}px) rotate(180deg) scale(1.3)`},{transform:`translate(${dx}px,${dy}px) rotate(360deg)`}],{duration:550,delay:delay+i*70,easing:'ease-in-out',fill:'both'}).onfinish=()=>e.remove()}}
const face=(c,back)=>{if(c)return mkCard(c,back);const e=document.createElement('div');e.className='card back b'+back;return e};
function renderPoker(){const g=S.g,me=S.me,L=S.lobby,P=id=>L.players.find(p=>p.id===id)||{name:g.names[id],back:0};
 show('poker');showReaction(S.reaction);
 const key=S.room+g.hand;
 if(PK?.key!==key){PK={key,board:0,seat:{},in:{},fresh:true};$('#pboard').innerHTML='';
  const n=g.order.length,i0=Math.max(0,g.order.indexOf(me));$('#pseats').innerHTML='';
  g.order.forEach((_,k)=>{const id=g.order[(i0+k)%n],a=Math.PI/2+k*2*Math.PI/n,x=Math.cos(a),y=Math.sin(a);
   const s=document.createElement('div');s.className='seat'+(id===me?' me':'');s.style.cssText=`left:${50+38*x}%;top:${50+(y>0?45:48)*y}%`;
   s.innerHTML=`<div class="hole"></div><div class="plate"><span></span><b></b><div class="tag"></div></div>`;
   const bet=document.createElement('div');bet.className='pbet';bet.style.cssText=`left:${50+25*x}%;top:${50+(y>0?29:33)*y}%`;
   $('#pseats').append(s,bet);PK.seat[id]={s,bet,sig:''}})}
 const deck=rectOf($('#ppot'));
 g.order.forEach((id,i)=>{const{s,bet}=PK.seat[id],o=PK.seat[id],p=P(id);
  s.classList.toggle('turn',g.turn===id);s.classList.toggle('fold',g.folded.includes(id));s.classList.toggle('win',!!g.wins[id]);
  s.querySelector('.plate span').textContent=p.name;s.querySelector('.plate b').textContent=g.stack[id];
  s.querySelector('.dbtn')?.remove();if(g.btn===id)s.querySelector('.plate').insertAdjacentHTML('beforeend','<i class="dbtn">D</i>');
  s.querySelector('.tag').textContent=g.over?(g.wins[id]?'+'+g.wins[id]+' ':'')+(g.made[id]||''):g.last[id]||'';
  const sig=JSON.stringify(g.hole[id]);
  if(o.sig!==sig){const box=s.querySelector('.hole');box.innerHTML='';
   g.hole[id].forEach((c,j)=>{const e=face(c,p.back);box.appendChild(e);flyIn(e,deck,{delay:PK.fresh?j*g.order.length*90+i*90:j*120,flip:!!c,fromBack:p.back})});o.sig=sig}
  const v=g.in[id],old=PK.in[id]||0;
  if(v>old){chipFly(s.querySelector('.plate'),bet.style.display==='none'?$('#ppot'):s.querySelector('.hole'),3);sfx('pop')}
  if(!v&&old&&!g.over)chipFly(bet,$('#pstack'),3);
  bet.innerHTML=v&&!g.over?`<i class="chip" style="--c:#d32f2f"></i>${v}`:'';PK.in[id]=v});
 g.board.slice(PK.board).forEach((c,i)=>{const e=mkCard(c,0);$('#pboard').appendChild(e);flyIn(e,deck,{delay:i*160,flip:true})});PK.board=g.board.length;PK.fresh=false;
 if(g.over){const hit=new Set(g.win5.map(c=>c.r+'-'+c.s));document.querySelectorAll('#poker .card[data-k]').forEach(e=>e.classList.toggle('hit',hit.has(e.dataset.k)))}
 $('#ppot').textContent='Банк: '+g.pot;$('#pstack').innerHTML=g.over?'':chipsHTML(g.pot-Object.values(g.in).reduce((a,b)=>a+b,0));
 if(g.over&&!PK.done){PK.done=true;Object.keys(g.wins).forEach(id=>chipFly($('#ppot'),PK.seat[id].s,10,500));if(g.wins[me]){sfx('win');confetti()}}
 $('#pinfo').innerHTML=g.over?(g.champ?em('trophy')+' Чемпион: '+esc(g.names[g.champ]):'Раздача окончена'):esc((g.turn===me?'Твой ход':g.turn?'Ходит '+g.names[g.turn]:'…')+(g.my?' · '+g.my:''));
 $('#pcombo').innerHTML=g.myHint?`<b>Комбинация: ${g.myHint.made}</b><span>${g.myHint.hint}</span>`:'';
 clearInterval(pkTimer);const end=Date.now()+g.left,bar=$('#pbar');const tick=()=>bar.style.width=g.turn?Math.max(0,(end-Date.now())/(g.cfg.sec*10))+'%':'0';tick();pkTimer=setInterval(tick,200);
 pkActions(g,me,L.host===me)}
function pkActions(g,me,host){const box=$('#pacts');
 const sig=[g.hand,g.turn,g.street,g.cur,g.over,host].join();if(box.dataset.sig===sig)return;box.dataset.sig=sig;box.innerHTML='';
 const btn=(text,cls,fn,to=box)=>{const b=document.createElement('button');b.className='btn '+cls;b.textContent=text;b.onclick=fn;to.appendChild(b);return b};
 if(g.over){if(host){btn(g.champ?'Новый турнир':'Следующая раздача','',()=>send({t:'again'}));btn('В лобби','alt',()=>send({t:'lobby'}))}return}
 if(g.turn!==me)return;
 const owe=g.cur-g.in[me],max=g.in[me]+g.stack[me];
 btn('Фолд','danger',()=>send({t:'fold'}));
 owe>0?btn('Колл '+Math.min(owe,g.stack[me]),'alt',()=>send({t:'call'})):btn('Чек','alt',()=>send({t:'check'}));
 if(max<=g.cur||!g.canRaise)return;
 const min=Math.min(g.minTo,max),go=btn('','',()=>send({t:'raise',to:+r.value}));
 const row=document.createElement('div');row.className='rz';box.appendChild(row);
 const r=document.createElement('input');r.type='range';r.min=min;r.max=max;r.value=min;row.appendChild(r);
 const upd=()=>go.textContent=+r.value===max?'Олл-ин '+max:(g.cur?'Рейз до ':'Бет ')+r.value;r.oninput=upd;
 const set=v=>{r.value=Math.max(min,Math.min(max,v));upd()};
 btn('Банк','alt',()=>set(g.cur+g.pot+Math.max(0,owe)),row);btn('Всё','alt',()=>set(max),row);upd()}
