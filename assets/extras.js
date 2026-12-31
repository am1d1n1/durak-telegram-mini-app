// Иконки в кнопках, зрители, горячие клавиши, сброс партии и интеграция с Discord
(()=>{
const put=(sel,icon)=>{const e=$(sel);if(e&&!e.querySelector('.ic'))e.insertAdjacentHTML('afterbegin',ic(icon))};
[['#play','play'],['#bot-play','robot'],['#resume','arrow-counter-clockwise'],['#bk','gear-six'],['#rl','book-open'],
 ['#copy-room','copy'],['#back-lobby','arrow-left'],['#inv','user-plus'],['#add-bot','plus'],['#remove-bot','minus'],
 ['#emotion-button','smiley'],['#emo21','smiley'],['#bet-button','target'],['#cfg-button','gear-six'],['#cfg21','gear-six'],
 ['#leave-game','x'],['#leave21','x'],['#poker [data-a=emo]','smiley'],['#poker [data-a=cfg]','gear-six'],
 ['#poker [data-a=help]','question'],['#poker [data-a=exit]','x']].forEach(([s,i])=>put(s,i));
document.querySelectorAll('.suit').forEach((e,i)=>e.innerHTML=ic(['spade','heart','diamond','club'][i]));

// вернуть всех в лобби (если кто-то ушёл и партия зависла)
document.querySelectorAll('#game #toolbar,#g21 #toolbar,#poker #toolbar').forEach(bar=>{
 const b=document.createElement('button');b.className='tbtn abort';b.title='Вернуть всех в лобби';b.setAttribute('aria-label',b.title);
 b.innerHTML=ic('arrow-counter-clockwise');bar.insertBefore(b,bar.querySelector('.exit-game'));
 b.onclick=e=>{e.stopPropagation();modal('<h3>Прервать партию?</h3><p>Все вернутся в лобби, результат этой партии не засчитается.</p><div class="col" style="width:100%"><button class="btn danger" id="abort-yes">Прервать</button><button class="btn alt" id="abort-no">Играть дальше</button></div>');
  $('#abort-yes').onclick=()=>{send({t:'abort'});$('#modal').classList.remove('on')};
  $('#abort-no').onclick=()=>$('#modal').classList.remove('on')}});

document.body.insertAdjacentHTML('beforeend','<div id="watch" hidden></div>');
const NAMES={durak:'Дурак','21':'21 очко',poker:'Покер'};
const base=render;
render=function(){
 base();
 const L=S.lobby,playing=!!S.g;
 document.body.classList.toggle('spectator',!!S.spectator);
 const hostOn=L.players.find(p=>p.id===L.host)?.on;
 document.body.classList.toggle('can-abort',!S.spectator&&(L.host===S.me||!hostOn));
 const w=$('#watch');w.hidden=!S.watching&&!S.spectator;
 w.innerHTML=ic('eye')+(S.spectator?'Ты смотришь. Сядешь за стол, когда освободится место':'Зрителей: '+S.watching);
 window.DC?.presence(NAMES[S.g?.type||(playing?'durak':L.cfg.game)],playing?'Идёт партия, игроков: '+S.g.order.length:'В лобби, игроков: '+L.players.length);
};

// горячие клавиши (по физическим клавишам, раскладка не важна)
const press=sel=>{const b=$(sel);if(b&&b.offsetParent!==null){b.click();return true}};
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea'))return;
 if(e.code==='Escape'){$('#modal').classList.remove('on');$('#emotions').hidden=true;return}
 if(!S?.g||$('#modal').classList.contains('on'))return;
 const n=/^Digit(\d)$/.exec(e.code);
 if(n){const r=Object.keys(REACT)[(+n[1]+9)%10];send({t:'reaction',e:r});return}
 if(S.spectator)return;
 const map={Space:['#acts [data-a=pass]','#acts [data-a=def]','#acts21 [data-a=hit]','#end.on #again'],
  KeyT:['#acts [data-a=take]'],KeyR:['#acts [data-a=tr]'],KeyS:['#acts21 [data-a=stand]'],KeyE:['#emotion-button','#emo21','#poker [data-a=emo]']}[e.code];
 if(map&&map.some(press))e.preventDefault()});

// пока вход не прошёл, играть нельзя: иначе человек попадёт гостем за отдельный стол
window.startDiscord=boot=>{
 const btns=['#play','#bot-play'].map(s=>$(s)),sub=$('#menu .sub');
 const retry=document.createElement('button');retry.className='btn alt';retry.textContent='Повторить вход';retry.hidden=true;
 sub.after(retry);
 const login=()=>{retry.hidden=true;btns.forEach(b=>b.disabled=true);sub.textContent='Входим в Discord…';
  window.DCReady=boot();
  window.DCReady.then(dc=>{window.DC=dc;btns.forEach(b=>b.disabled=false);
    sub.innerHTML=`<span class="me-chip">${avatar(dc)}<b>${esc(dc.name)}</b></span>`})
  .catch(e=>{console.error(e);sub.textContent='Не получилось войти. '+e.message;retry.hidden=false})};
 retry.onclick=login;login();
};
// если аватарка не загрузилась, показываем первую букву ника
addEventListener('error',e=>{const i=e.target;if(i.matches?.('img.av-img')){const x=document.createElement('span');x.className='av';x.textContent=i.dataset.l||'?';i.replaceWith(x)}},true);
})();
