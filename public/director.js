/* Режисер: хто, що й коли говорить. Єдине місце, що відтворює звук.
   Сцену знає лише через O.set / voice / gesture / focus / calm; файли реплік бере з /api/lines.
   Коротка репліка ніколи не ламає сценарій: немає файлу чи звуку - say() просто завершується. */
window.Director=(()=>{
'use strict';
const audio=new Audio(),wait=ms=>new Promise(r=>setTimeout(r,ms));
let O=null,ctx=null,an,gain,buf,unlocked=false;
let num=0,cut=null,fading=null;   // номер репліки, як її обірвати, триває згасання
let lines=null;const bag={},last={};
const AHEAD={x:0,y:0};            // просто на гостя

// ---------- звук ----------
const SILENCE='data:audio/wav;base64,'+btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0'+'\x80'.repeat(400));
// Викликати прямо в обробнику кліку, до першого await: інакше Safari заблокує звук
function unlock(){
  try{
    if(!ctx){ctx=new AudioContext();an=ctx.createAnalyser();an.fftSize=1024;buf=new Float32Array(an.fftSize);gain=ctx.createGain();
      ctx.createMediaElementSource(audio).connect(an).connect(gain).connect(ctx.destination)} // гучність після аналізатора: тихе бурмотіння теж рухає ротом
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    if(!unlocked&&!cut){audio.src=SILENCE;audio.play().then(()=>unlocked=true,()=>{})}
  }catch(e){console.warn('Звук недоступний:',e.message)}
}
const level=()=>{an.getFloatTimeDomainData(buf);let s=0;for(const x of buf)s+=x*x;return Math.max(0,Math.min(1,(Math.sqrt(s/buf.length)-.012)*5))}; // нижче .012 - шум паузи, рот закритий

// Згасити поточну репліку. Її обіцянка завершується одразу, тихо
function stop(ms=200){
  num++;if(!cut)return fading||Promise.resolve();
  cut();cut=null;audio.onended=audio.onerror=null;gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(gain.gain.value,ctx.currentTime);gain.gain.linearRampToValueAtTime(0,ctx.currentTime+ms/1000);
  return fading=wait(ms).then(()=>{audio.pause();O.voice(null);fading=null});
}
// 'end' - прозвучало до кінця, 'cut' - обірвали, 'fail' - звуку немає. near: дія за 0,3 с до кінця
async function play(url,{state,volume=1,near}={}){
  if(!ctx)return'fail';
  stop(120);const my=num;await fading;if(my!==num)return'cut';
  let tm;const over=new Promise(ok=>{cut=()=>ok('cut');audio.onended=()=>ok('end');audio.onerror=()=>ok('fail')});
  gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(volume,ctx.currentTime);
  audio.src=url;
  const go=audio.play().then(()=>{
    if(my!==num)return;O.voice(level);if(state)O.set(state);
    if(near)tm=setTimeout(near,Math.max(0,(audio.duration||0)*1000-300));
    return over;
  },()=>my===num?'fail':'cut');
  const res=await Promise.race([go,over,wait(120000).then(()=>'fail')]);
  clearTimeout(tm);
  if(my===num){cut=null;audio.onended=audio.onerror=null;audio.pause();O.voice(null)} // обірвану прибирає stop()
  return res;
}

// ---------- репліки ----------
const load=async()=>{if(!lines)try{const r=await fetch('/api/lines');if(r.ok)lines=await r.json()}catch{}return lines||{}};
// Випадкова репліка групи, без повтору, доки не прозвучали всі
async function say(group,opt){
  const my=num,all=(await load())[group]||[];if(my!==num)return'cut';if(!all.length)return'fail';
  if(!bag[group]?.length){const b=[...all];for(let i=b.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]]}
    if(b.length>1&&b[b.length-1]===last[group])b.unshift(b.pop());bag[group]=b}
  return play(last[group]=bag[group].pop(),opt);
}

// ---------- привітання: гість у полі ----------
let visit=0,greeted=false,tiltT=0;
// to - куди дивитися; may() - чи доречно зараз говорити; без may лише поворот голови
async function greet(to,may){
  const my=++visit,still=()=>my===visit;O.focus(to);
  const rest=()=>{if(!still())return;O.focus({x:to.x*.6,y:to.y*.6});const later=()=>{tiltT=setTimeout(()=>{if(O.state==='idle')O.gesture('tilt');later()},5000+Math.random()*4000)};clearTimeout(tiltT);later()};
  if(O.state==='sleep')O.set('wake');
  for(let i=0;i<60&&O.state==='wake';i++){await wait(100);if(!still())return}
  if(may&&!greeted&&O.state==='idle'&&may()){
    greeted=true;const r=await say('tease',{near:()=>{if(O.state==='idle')O.gesture('wink')}});
    if(r==='fail'&&still()&&O.state==='idle')O.gesture('wink'); // запису ще немає: вітається мовчки
  }
  rest();
}
function leave(){visit++;clearTimeout(tiltT);O.focus(null)}

// ---------- очікування відповіді ----------
// got - обіцянка відповіді, mood - обіцянка настрою питання. Доки настрій невідомий, питання вважаємо важким
async function hold(got,mood){
  leave();let done=false,calm=true;O.calm(true);
  const t0=performance.now(),end=got.then(()=>{},()=>{}).then(()=>{done=true}),nap=ms=>Promise.race([end,wait(Math.max(0,ms))]);
  mood.then(m=>{if(m==='usual'&&!done){calm=false;O.calm(false)}},()=>{});
  await nap(1200);
  if(!done&&!calm){await Promise.race([say('mumble',{volume:.5}),end]);if(done)await stop(200)}
  await nap(5000-(performance.now()-t0));
  for(let i=0;i<(calm?1:2)&&!done;i++){
    O.focus(AHEAD);await say(calm?'calm':'filler');O.focus(null);  // договорює, навіть якщо відповідь уже є
    if(!done)await nap(6000);
  }
  await end;
}
// Відповідь. false - звук не запустився
async function answer(url,calm){
  const r=await play(url,{state:'speak'});if(r!=='end')return r==='cut';
  O.voice(()=>0);O.focus(AHEAD);await wait(300);           // останнє слово: пауза й погляд на гостя
  if(!calm&&Math.random()<.4)O.gesture('wink');
  await wait(500);return true;
}
// Гість отримав своє: наступний починає з чистого аркуша
function rest(served){O.voice(null);O.focus(null);O.calm(false);O.set('idle');if(served)greeted=false}

return{init(scene){O=scene;load()},unlock,say,play,stop,greet,leave,hold,answer,rest};
})();
