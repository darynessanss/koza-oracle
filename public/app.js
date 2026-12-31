{
const $=i=>document.getElementById(i);
// ---------- колода: 22 + 4 × 14 ----------
const MAJ=[['Блазень','перед тобою чистий початок, і легкість зараз цінніша за план'],['Маг','усе потрібне вже лежить у тебе під руками, бракує лише дії'],['Верховна Жриця','відповідь ти вже знаєш, просто вона ще не прозвучала вголос'],['Імператриця','те, що ти доглядаєш, почне рости, але своїм темпом'],['Імператор','час встановити правила й тримати слово, насамперед перед собою'],['Ієрофант','шукай того, хто вже пройшов цей шлях, і не соромся питати'],['Закохані','це вибір серця, і половинчастої відповіді тут не буде'],['Колісниця','рух уже почався, тримай віжки обома руками'],['Сила','м’якість здолає те, чого не зрушив натиск'],['Відлюдник','відійди на крок від шуму, у тиші стане видно дорогу'],['Колесо Фортуни','коло повертається, і не все в ньому залежить від тебе'],['Справедливість','повернеться рівно те, що було вкладено'],['Повішений','пауза дратує, проте саме вона змінить твій погляд'],['Смерть','одне завершується насправді, і тримати його вже не варто'],['Поміркованість','змішуй потроху, крайнощі зараз коштують дорого'],['Диявол','придивись, що тебе тримає: замок там давно відчинений'],['Вежа','хитке впаде, зате фундамент нарешті стане видно'],['Зірка','надія тут не втіха, а справжній орієнтир'],['Місяць','не все є тим, чим здається, не поспішай із висновками'],['Сонце','буде ясно й тепло, дозволь собі радіти без застережень'],['Суд','давнє питання повернеться, щоб нарешті отримати відповідь'],['Світ','коло замикається добре, дорога привела саме туди, куди треба']];
const SU=[['Жезли','Жезлів'],['Кубки','Кубків'],['Мечі','Мечів'],['Пентаклі','Пентаклів']];
const RA=['Туз','Двійка','Трійка','Четвірка','П’ятірка','Шістка','Сімка','Вісімка','Дев’ятка','Десятка','Паж','Лицар','Королева','Король'];
// зміст молодших арканів за малюнками Райдера-Вейта: Жезли, Кубки, Мечі, Пентаклі
const MIN=[["іскра задуму, який хочеться схопити негайно", "вибір між безпечним берегом і ширшим світом, рішення ще не прийняте", "кораблі вже в дорозі, перші результати видно на обрії", "свято, дім, міцна домовленість, привід зупинитися й порадіти", "метушлива суперечка, де всі махають палицями і ніхто не слухає", "публічний успіх і визнання, яке легко сплутати з любов'ю", "оборона своєї позиції проти багатьох, стояти доведеться самотужки", "усе летить швидко: новини, поїздки, повідомлення", "втома після боїв, пильність, остання оборона", "завеликий тягар, узятий добровільно, за яким не видно дороги", "захоплена звістка, свіжа цікавість, ще без досвіду", "порив і пригода, багато вогню, мало плану", "впевнена привабливість, тепло, яке тримає кімнату", "лідер із баченням, якому нудно від дрібниць"], ["почуття переливаються через край, серце відкрите", "взаємність, союз рівних, угода двох", "дружба, спільна радість, келихи вгору", "нудьга й апатія: чаша поруч, а погляд її не помічає", "жаль за розлитим, хоча дві чаші за спиною ще повні", "ностальгія, дитинство, подарунок із минулого", "забагато ілюзій і фантазій, жодна ще не обрана", "тихий відхід від того, що складене рівно, але не гріє", "здійснене бажання й самовдоволення", "сімейна гармонія, щастя, яким хочеться хвалитися", "несподіване почуття, дивна й ніжна звістка", "романтик із пропозицією, красиві слова, повільний кінь", "глибока чуйність, ризик потонути в чужих почуттях", "спокій на поверхні неспокійного моря, стримані емоції"], ["різка ясність, правда, що розрубує вузол", "рішення відкладають із зав'язаними очима, крихка рівновага", "розбите серце, болюча правда, зрада очікувань", "перепочинок, тиша, відновлення сил", "перемога, після якої нікому потиснути руку", "відплиття від неспокою до тихішого берега, важкий вантаж із собою", "хитрість, утеча з чужим, спроба обіграти без чесної розмови", "пастка, яка тримається на власному переконанні: пута слабкі, ноги вільні", "безсоння, тривога, нічні думки страшніші за події", "болісний кінець історії, нижче вже нікуди, на обрії світає", "гострий розум, пильність, плітки й запитання", "атака на повній швидкості, правота без гальм", "тверезий розум, чесність без прикрас, пережита втрата", "холодна логіка, правила, справедливий, але суворий вирок"], ["реальна матеріальна можливість, насіння достатку", "жонглювання грошима й справами, рівновага на хвилях", "майстерність і командна робота, визнання фахівців", "мертва хватка за своє: безпечно, але рук уже не розтиснути", "нестача й холод, а освітлене вікно поруч лишається непоміченим", "щедрість і залежність, терези в руках того, хто дає", "пауза перед урожаєм: чи варте воно вкладеної праці", "старанне ремесло, та сама дія знову й знову до майстерності", "самостійний достаток, приємна самота у власному саду", "родинний капітал, спадок, довготривала стабільність", "навчання, перший практичний крок, зачарованість монетою", "надійна повільна праця, кінь, що стоїть на місці", "практична турбота, затишок, уміння господарювати", "статок і влада, міцно вкорінені в землю"]];
const SUITS=['Старші аркани','Жезли','Кубки','Мечі','Пентаклі'];
const DECK=[...MAJ.map(([n,m])=>({n,m,g:0})),...SU.flatMap(([,of],s)=>RA.map((r,k)=>({n:r+' '+of,m:MIN[s][k],g:s+1})))].map((c,i)=>({...c,i,en:CARD_EN[i]}));
let tab=0,card=null,busy=false,O=null,act=-1,shown=[],back='';
const nrm=s=>s.toLowerCase().replace(/[’'ʼ`]/g,''),pop=$('pop'),Q=$('q'),opened=()=>pop.classList.contains('on');
// «7 мечів», «сімка», «кубки туз» - усе знаходиться: кожне слово запиту шукаємо окремо
const NUM={'1':'туз','2':'двійка','3':'трійка','4':'четвірка','5':'пятірка','6':'шістка','7':'сімка','8':'вісімка','9':'девятка','10':'десятка'};
const hit=(c,q)=>{const t=nrm(c.n+' '+SUITS[c.g]).split(' ');return q.split(/\s+/).every(w=>t.some(x=>x.startsWith(NUM[w]||w)))};
function deck(){
  const q=nrm(Q.value.trim());shown=DECK.filter(c=>q?hit(c,q):c.g===tab);act=q&&shown.length?0:-1;
  $('tabs').innerHTML=SUITS.map((t,i)=>`<button class="pill" type="button" data-t="${i}" aria-pressed="${!q&&i===tab}">${t}</button>`).join('');
  $('deck').innerHTML=shown.map((c,k)=>`<button type="button" role="option" id="o${c.i}" tabindex="-1" data-c="${c.i}" aria-selected="${card===c.i}" class="${k===act?'act':''}">${cardArt(c.i)}${c.n}</button>`).join('')||'<p>Такої карти немає. Спробуй, наприклад, «вежа» або «7 мечів».</p>';
  $('deck').scrollTop=0;
}
function place(){const m=document.querySelector('main').getBoundingClientRect(),f=document.querySelector('.find').getBoundingClientRect(),b=$('cb').getBoundingClientRect(),stack=innerWidth/innerHeight<=1.15;
  pop.style.left=b.left-m.left+'px';pop.style.width=b.width+'px';pop.style.top=f.bottom-m.top+10+'px';pop.style.maxHeight=(stack?460:Math.max(260,innerHeight-f.bottom-24))+'px'}
function open_(){if(busy)return;if(!opened()){deck();place();pop.classList.add('on');Q.setAttribute('aria-expanded','true');if(innerWidth/innerHeight<=1.15)$('cb').scrollIntoView({behavior:'smooth',block:'start'})}wake()}
function close_(){pop.classList.remove('on');Q.setAttribute('aria-expanded','false');Q.removeAttribute('aria-activedescendant')}
function mark(k){if(!shown.length)return;act=Math.max(0,Math.min(shown.length-1,k));[...$('deck').children].forEach((x,n)=>x.classList.toggle('act',n===act));const e=$('deck').children[act];e.scrollIntoView({block:'nearest'});Q.setAttribute('aria-activedescendant',e.id)}
function pick(i){card=i;Q.value='';$('msg').textContent='';close_();chosen()}
function chosen(){const c=DECK[card];$('sel').innerHTML=c?`${cardArt(c.i)}<div><b>${c.n}</b><p>${SUITS[c.g]}</p><button class="pill" type="button" id="chg">Змінити карту</button></div>`:`<div class="fan">${`<span class="art"><img src="${back}" alt=""></span>`.repeat(3)}</div><div><p style="margin:0">Витягни карту зі своєї колоди та знайди її тут</p></div>`}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=+b.dataset.t;Q.value='';deck()};
$('deck').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.c)};
$('sel').onclick=e=>{if(e.target.id==='chg'){tab=DECK[card].g;Q.focus();open_()}};
Q.onfocus=Q.onclick=open_;Q.oninput=()=>{open_();deck()};
$('tg').onclick=()=>opened()?close_():Q.focus();
$('tg').onmousedown=e=>e.preventDefault();
Q.onkeydown=e=>{const cols=getComputedStyle($('deck')).gridTemplateColumns.split(' ').length,m={ArrowDown:cols,ArrowUp:-cols,ArrowRight:1,ArrowLeft:-1}[e.key];
  if(m&&(Math.abs(m)>1||cols===1||!Q.value)){e.preventDefault();if(!opened())return open_();mark(act<0?0:act+m)}
  else if(e.key==='Enter'){e.preventDefault();if(opened()&&act>=0)pick(shown[act].i)}
  else if(e.key==='Escape'||e.key==='Tab')close_()};
document.addEventListener('pointerdown',e=>{if(opened()&&!pop.contains(e.target)&&!$('cb').querySelector('.find').contains(e.target))close_()});
addEventListener('resize',()=>opened()&&place());
$('ask').oninput=()=>$('cnt').textContent=$('ask').value.length+' / 300';

// ---------- стани ----------
const ST={sleep:'Оракул спить. Торкнись його',wake:'Оракул прокидається…',idle:'Оракул слухає тебе',think:'Оракул дивиться в кулю…',speak:'Оракул говорить'};
const wake=()=>{if(O&&O.state==='sleep')O.set('wake')};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

// ---------- сервер ----------
async function api(method,path,body){
  const r=await fetch('/api'+path,{method,...(body&&{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  if(!r.ok)throw Error('http_'+r.status);return r.json();
}

// ---------- тренування характеру: журнал, оцінки, побажання ----------
let log=[],wish='';
const pull=async()=>{const t=await api('GET','/training');log=t.answers;wish=t.wish};
const HINT=document.querySelector('#log .hint').textContent;
const flying=new Set(),sent=p=>{flying.add(p);return p.finally(()=>flying.delete(p)).then(()=>HINT,()=>'Не збереглося: сервер не відповідає.').then(t=>document.querySelector('#log .hint').textContent=t)};
const late={},later=(k,f)=>{clearTimeout(late[k]?.t);const go=()=>{clearTimeout(late[k].t);delete late[k];f()};late[k]={go,t:setTimeout(go,400)}}; // пишемо, коли людина перестала друкувати
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
// що змінилося в оцінках від останнього відправлення
const lesson=r=>r.source==='live'&&(r.mark==='good'||r.mark==='bad'&&(r.note||'').trim())?r.mark+(r.mark==='bad'?r.note.trim():''):'';
function base(said=''){
  const n=m=>log.filter(r=>r.learned?.mark===m).length,fresh=log.filter(r=>lesson(r)!==(r.learned?r.learned.mark+r.learned.note:'')).length,
    mute=log.filter(r=>r.source==='live'&&r.mark==='bad'&&!(r.note||'').trim()).length;
  $('learn').disabled=!fresh;$('learn').textContent='Відправити в базу знань'+(fresh?': '+fresh:'');
  $('base').textContent=said+`У базі: вдалих ${n('good')}, зауважень ${n('bad')}.`+(fresh?'':' Нових оцінок немає.')+(mute?` Без пояснення «Не те»: ${mute}. Допиши, що не так, інакше в базу не потрапить.`:'');
}
$('learn').onclick=async()=>{
  $('learn').disabled=true;Object.values(late).forEach(l=>l.go()); // недописане зберігаємо негайно
  try{await Promise.all(flying);const t=await api('POST','/training/learn');log=t.answers;journal();base('Готово, Коза це вивчила. ')}
  catch{base('Не відправилося: сервер не відповідає. ')}
};
function journal(){
  base();
  $('wish').value=wish;const L=log;
  $('li').replaceChildren(...(L.length?L.map(r=>{
    const note=el('input',{type:'text',value:r.note||'',placeholder:'Що саме не так?',ariaLabel:'Зауваження',className:'note',hidden:r.mark!=='bad',oninput(){r.note=this.value;base();later(r.id,()=>sent(api('PATCH','/training/'+r.id,{note:r.note})))}});
    const mk=(m,t)=>{const b=el('button',{type:'button',className:'pill',textContent:t,onclick(){r.mark=r.mark===m?'':m;sent(api('PATCH','/training/'+r.id,{mark:r.mark}));base();for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x.dataset.m===r.mark);note.hidden=r.mark!=='bad';if(r.mark==='bad')note.focus()}});b.dataset.m=m;b.setAttribute('aria-pressed',r.mark===m);return b};
    return el('article',{},el('small',{textContent:`${r.cardName} · ${new Date(r.time).toLocaleString('uk-UA')}${r.source==='spare'?' · запасна: '+r.why:''}`}),el('b',{textContent:r.question}),el('p',{textContent:r.answer}),el('div',{className:'marks'},...(r.source==='live'?[mk('good','Так і треба'),mk('bad','Не те')]:[el('small',{textContent:'Записана заздалегідь, тому в базу не йде.'})])),r.source==='live'?note:'')}):[el('p',{className:'none',textContent:'Постав Оракулу питання, і його відповідь з’явиться тут текстом. Познач її та відправ у базу знань.'})]));
}
$('wish').oninput=()=>{wish=$('wish').value;later('wish',()=>sent(api('PUT','/training/wish',{wish})))};
$('ol').onclick=async()=>{await sent(pull());journal();$('log').showModal()};
$('cl').onclick=()=>$('log').close();
$('cp').onclick=async()=>{const t='ПОБАЖАННЯ\n'+(wish||'-')+'\n\n'+log.map(r=>`[${{good:'ТАК І ТРЕБА',bad:'НЕ ТЕ'}[r.mark]||'без оцінки'}] ${r.cardName}\nПитання: ${r.question}\nВідповідь: ${r.answer}${r.note?'\nЗауваження: '+r.note:''}`).join('\n\n');
  try{await navigator.clipboard.writeText(t);$('cp').textContent='Скопійовано'}catch{$('cp').textContent='Не вдалося скопіювати'}setTimeout(()=>$('cp').textContent='Скопіювати для чату',2000)};

$('go').onclick=async()=>{
  if(busy||!O)return;Director.unlock();const q=$('ask').value.trim();
  if(!q){$('msg').textContent='Спершу напиши своє питання.';$('ask').focus();return}
  if(card===null){$('msg').textContent='Обери карту, яка тобі випала.';Q.focus();return}
  Director.leave();Director.stop(200);
  $('msg').textContent='';busy=true;$('go').disabled=true;const c=DECK[card];
  if(O.state==='sleep'){O.set('wake');await wait(2800)}
  if(innerWidth/innerHeight<1.15)scrollTo({top:0,behavior:'smooth'});
  O.set('think');let served=false;
  try{
    const mood=api('POST','/mood',{question:q}).then(m=>m.mood).catch(()=>'warm'); // не знаємо - поводимося обережно
    const got=Promise.all([api('POST','/oracle',{question:q,card:c.i}),wait(4000)]);
    await Director.hold(got,mood);
    const [r]=await got;if(!r.audioUrl||!await Director.answer(r.audioUrl,await mood!=='usual'))throw Error('no audio');
    served=true;$('ask').value='';$('ask').oninput();card=null;chosen();
  }catch(e){console.error(e);$('msg').textContent='Куля затуманилась. Запитай ще раз.'}
  Director.rest(served);busy=false;$('go').disabled=false;
};
$('dbg').hidden=!new URLSearchParams(location.search).has('train'); // гості цього рядка не бачать; господарю - адреса з ?train
$('dbg').onclick=e=>{const s=e.target.dataset.s;if(s&&O&&!busy)O.set(s)};
$('c').onclick=()=>{Director.unlock();wake()};
// гість у полі: Коза повертається до нього, а біля порожнього питання ще й озивається
const side=()=>innerWidth/innerHeight>1.15?{x:1,y:0}:{x:0,y:-1};
$('ask').onpointerdown=$('ask').onclick=$('ask').onkeydown=Q.onpointerdown=()=>Director.unlock();
$('ask').onfocus=()=>{if(O&&!busy)Director.greet(side(),()=>!busy&&!$('ask').value.trim()&&document.activeElement===$('ask'))};
Q.addEventListener('focus',()=>{if(O&&!busy)Director.greet(side())});
$('ask').onblur=()=>{if(O&&!busy)Director.leave()};Q.addEventListener('blur',()=>{if(O&&!busy)Director.leave()});
addEventListener('pointermove',e=>{if(!O)return;const r=$('c').getBoundingClientRect(),w=innerWidth/innerHeight>1.15;O.look(Math.max(-1,Math.min(1,(e.clientX/r.width-(w?.33:.5))*1.8)),Math.max(-1,Math.min(1,(.38-e.clientY/r.height)*1.8)))});
back=Oracle.cardBack().toDataURL('image/jpeg',.85);chosen();
// даємо сторінці намалюватися, потім збираємо сцену
setTimeout(()=>{try{O=Oracle.init($('c'),{onerror:()=>$('st').textContent='Картинка оракула не завантажилась. Онови сторінку.',fx:Math.min(+(new URLSearchParams(location.search).get('fx')??1)||0,matchMedia('(prefers-reduced-motion: reduce)').matches?.3:1),...window.__opt});O.onstate=s=>{$('st').textContent=ST[s];$('st').style.setProperty('--dot',{think:'#ff4a3d',speak:'#fff',sleep:'#8fb9d4'}[s]||'#ffcf73')};$('st').textContent=ST.sleep;window.__o=O;Director.init(O)}
  catch(e){console.error(e);$('st').textContent='Не вдалося запустити 3D. Увімкни апаратне прискорення у браузері й онови сторінку.'}},60);
}
