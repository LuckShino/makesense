/* MAKE SENSE: local original PCM loops, user-gesture audio, no gameplay timers. */
(() => {
'use strict';
const assetRoot=new URL('audio/',document.currentScript.src);
const STORE='makesense-audio-v1';
const defaults={enabled:true,bgm:.32,se:.55};
const clamp=(v,fallback)=>Number.isFinite(Number(v))?Math.max(0,Math.min(1,Number(v))):fallback;
let prefs={...defaults};
try{const p=JSON.parse(localStorage.getItem(STORE)||'null');if(p&&typeof p==='object')prefs={enabled:typeof p.enabled==='boolean'?p.enabled:true,bgm:clamp(p.bgm,.32),se:clamp(p.se,.55)};}catch{}
const names=['town','boss','randa','input','back','erase','select','submit','win','draw','lose'];
const bytes=new Map(),buffers=new Map(),inflight=new Map(),decoding=new Map();
let effectsPrepared=false;
let context=null,master=null,bgmBus=null,seBus=null,desired=null,active=null,attached=false,unlocked=false,status='',starts=0,revision=0,resuming=false;
const offsets={town:0,boss:0,randa:0};
const FADE_OUT=.55,FADE_IN=.65,GAP=.035;
const recipes={input:[[0,79,.043,.24]],back:[[0,74,.046,.21]],erase:[[0,72,.04,.18],[.032,67,.06,.14]],select:[[0,74,.065,.23],[.05,81,.075,.20]],submit:[[0,76,.055,.23],[.045,83,.095,.21]],win:[[0,74,.14,.17],[.095,78,.14,.17],[.19,81,.23,.20]],draw:[[0,76,.12,.17],[.13,76,.18,.13]],lose:[[0,69,.13,.15],[.12,66,.2,.13]]};
function save(){try{localStorage.setItem(STORE,JSON.stringify(prefs));}catch{}updateControls();}
function ramp(param,value,seconds=.035){if(!context)return;const now=context.currentTime;param.cancelScheduledValues(now);param.setValueAtTime(param.value,now);param.linearRampToValueAtTime(value,now+seconds);}
function levels(){if(!context)return;ramp(master.gain,prefs.enabled&&!document.hidden?1:0);ramp(bgmBus.gain,prefs.bgm*.52);ramp(seBus.gain,prefs.se*.82);}
function download(name){
 if(bytes.has(name))return Promise.resolve(bytes.get(name));
 if(inflight.has(name))return inflight.get(name);
 const p=fetch(new URL(name+'.wav',assetRoot)).then(r=>{if(!r.ok)throw new Error('Audio '+r.status);return r.arrayBuffer();}).then(b=>{bytes.set(name,b);return b;}).finally(()=>inflight.delete(name));
 inflight.set(name,p);return p;
}
function decode(name){
 if(buffers.has(name))return Promise.resolve(buffers.get(name));
 if(decoding.has(name))return decoding.get(name);
 const ctx=context;if(!ctx)return Promise.resolve(null);
 const promise=download(name).then(b=>new Promise((resolve,reject)=>{ctx.decodeAudioData(b.slice(0),resolve,reject);})).then(b=>{if(ctx===context)buffers.set(name,b);return b;}).finally(()=>decoding.delete(name));
 decoding.set(name,promise);return promise;
}
function prepare(){for(const name of names)download(name).catch(()=>{});}
function ensureContext(){
 if(context&&context.state!=='closed')return true;
 const C=window.AudioContext||window.webkitAudioContext;if(!C){status='このブラウザでは音声を利用できません。';updateControls();return false;}
 try{context=new C({latencyHint:'interactive'});master=context.createGain();bgmBus=context.createGain();seBus=context.createGain();bgmBus.connect(master);seBus.connect(master);master.connect(context.destination);master.gain.value=prefs.enabled&&!document.hidden?1:0;bgmBus.gain.value=prefs.bgm*.52;seBus.gain.value=prefs.se*.82;
  context.addEventListener('statechange',()=>{updateControls();});return true;
 }catch{status='音声を開始できませんでした。音声ボタンで再試行できます。';updateControls();return false;}
}
function unlock(){
 if(!prefs.enabled||document.hidden||!ensureContext())return;
 unlocked=true;
 // Prepare all result sounds on the first gesture, before the first battle.
 if(!effectsPrepared){effectsPrepared=true;for(const name of names.filter(n=>!['town','boss','randa'].includes(n)))decode(name).catch(()=>{});}
 // Called synchronously inside click/touchend/keydown. Never await before resuming.
 if(context.state!=='running'&&!resuming){resuming=true;context.resume().then(()=>{resuming=false;levels();playDesired();updateControls();}).catch(()=>{resuming=false;status='音声ボタンで再試行できます。';updateControls();});}
 else{levels();playDesired();}
 status='';
 // Tiny silent source unlocks older mobile WebKit without an audible cue.
 const source=context.createBufferSource();source.buffer=context.createBuffer(1,1,context.sampleRate);source.connect(master);source.start();
}
function retire(voice,fade=FADE_OUT){
 if(!voice)return;
 offsets[voice.name]=(Math.max(0,context.currentTime-voice.startedAt)+voice.offset)%voice.buffer.duration;
 ramp(voice.gain.gain,0,fade);try{voice.source.stop(context.currentTime+fade+.02);}catch{}
 voice.source.onended=()=>{voice.source.disconnect();voice.gain.disconnect();};
}
function playDesired(){
 if(!context||!unlocked||!prefs.enabled||document.hidden)return;
 if(active?.name===desired)return;
 if(!desired){if(active)retire(active);active=null;return;}
 const name=desired,token=revision;
 decode(name).then(buffer=>{
  if(!buffer||token!==revision||desired!==name||!prefs.enabled||document.hidden||active?.name===name)return;
  const gain=context.createGain(),source=context.createBufferSource();gain.gain.value=0;gain.connect(bgmBus);source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(gain);
  const old=active,offset=offsets[name]%buffer.duration;
  // Decode before fading; schedule sequential envelopes on the audio clock.
  // Cancelling a pending voice also cancels its future fade-in.
  const startAt=context.currentTime+(old?FADE_OUT+GAP:0);
  retire(old);source.start(startAt,offset);
  gain.gain.setValueAtTime(0,startAt);gain.gain.linearRampToValueAtTime(1,startAt+FADE_IN);
  active={name,source,gain,buffer,offset,startedAt:startAt};starts++;status='';updateControls();
 }).catch(()=>{if(desired===name){status='BGMを読み込めませんでした。音声ボタンで再試行できます。';updateControls();}});
}
function sync(game){
 const boss=game.screen==='boss'||(game.screen==='result'&&game.pending?.who==='異論'&&game.pending?.outcome==='DRAW');
 const townScreens=['intro','map','place','lab','quests','battle','randa-intro','clear','result'];
 const randa=game.screen==='randa-intro'||(game.screen==='battle'&&(game.question?.kind==='randomizer'||(game.step===5&&game.question?.kind!=='explore')));
 const p=game.pending;
 const silentResult=game.screen==='result'&&((p?.who==='異論'&&p.outcome==='LOSE')||((p?.who==='ランダ・マイザ'||p?.kind==='randomizer')&&p.outcome!=='WIN'));
 const openingStory=game.screen==='story'&&game.notice!=='explore';
 const next=silentResult?null:boss?'boss':randa?'randa':(openingStory||townScreens.includes(game.screen))?'town':null;
 if(next!==desired){desired=next;revision++;playDesired();}
 mount();
}
function beginBoss(){offsets.boss=0;if(active?.name==='boss'){retire(active,.08);active=null;}revision++;}
function synth(name,delay=0){
 if(!context||!recipes[name])return;
 const now=context.currentTime+delay;
 for(const [off,midi,dur,amp]of recipes[name]){const osc=context.createOscillator(),gain=context.createGain();osc.type='sine';osc.frequency.value=440*2**((midi-69)/12);gain.gain.setValueAtTime(0,now+off);gain.gain.linearRampToValueAtTime(amp,now+off+.004);gain.gain.exponentialRampToValueAtTime(.0001,now+off+dur);osc.connect(gain);gain.connect(seBus);osc.start(now+off);osc.stop(now+off+dur+.005);osc.onended=()=>{osc.disconnect();gain.disconnect();};}
}
function effect(name,delay=0){
 if(!unlocked||!prefs.enabled||prefs.se===0||document.hidden)return;unlock();if(!context)return;
 const buffer=buffers.get(name);if(buffer){const source=context.createBufferSource();source.buffer=buffer;source.connect(seBus);source.start(context.currentTime+delay);source.onended=()=>source.disconnect();}
 else{synth(name,delay);decode(name).catch(()=>{});}
}
function updateControls(){
 const toggle=document.querySelector('[data-audio="toggle"]');if(toggle){toggle.textContent=prefs.enabled?'♪ 音声 ON':'♪ 音声 OFF';toggle.setAttribute('aria-pressed',String(prefs.enabled));}
 for(const type of ['bgm','se']){const range=document.querySelector('[data-audio="'+type+'"]'),out=document.querySelector('[data-audio-value="'+type+'"]');if(range)range.value=String(Math.round(prefs[type]*100));if(out)out.textContent=Math.round(prefs[type]*100)+'%';}
 const info=document.querySelector('.audio-status');if(info)info.textContent=status;
}
function mount(){
 if(document.querySelector('.audio-controls'))return;
 const header=document.querySelector('.site-header');if(!header)return;
 const box=document.createElement('div');box.className='audio-controls';box.innerHTML='<button type="button" class="audio-toggle" data-audio="toggle" aria-label="音声のオン・オフ" aria-pressed="true">♪ 音声 ON</button><details class="audio-settings"><summary>音量</summary><div class="audio-settings__panel"><label>BGM <output data-audio-value="bgm"></output><input type="range" min="0" max="100" step="1" data-audio="bgm" aria-label="BGM音量"></label><label>SE <output data-audio-value="se"></output><input type="range" min="0" max="100" step="1" data-audio="se" aria-label="SE音量"></label><p>設定は自動保存されます。</p></div></details><span class="audio-status" role="status"></span>';
 header.appendChild(box);updateControls();
}
function init(){
 if(attached)return;attached=true;mount();prepare();
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-audio="toggle"]')){prefs.enabled=!prefs.enabled;save();if(prefs.enabled)unlock();else levels();return;}
  unlock();
 },true);
 document.addEventListener('touchend',()=>unlock(),{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(!e.repeat)unlock();},true);
 document.addEventListener('input',e=>{const type=e.target.dataset?.audio;if(type==='bgm'||type==='se'){prefs[type]=clamp(Number(e.target.value)/100,defaults[type]);save();levels();}},true);
 document.addEventListener('visibilitychange',()=>{levels();if(!document.hidden&&unlocked&&prefs.enabled&&context?.state==='running')playDesired();});
 window.addEventListener('pagehide',()=>{if(context)ramp(master.gain,0,.015);});
 window.addEventListener('pageshow',()=>{levels();});
}
window.MS_AUDIO={init,sync,effect,beginBoss,
 // Read-only diagnostics for verification: no game state or audio nodes exposed.
 snapshot:()=>({enabled:prefs.enabled,bgm:prefs.bgm,se:prefs.se,desired,active:active?.name||null,starts,contextState:context?.state||'not-started',loaded:[...buffers.keys()],status})};
})();
