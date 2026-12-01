// tntgames.fun connection: pausing, the Feedback button and ads.
// tnt-bridge.js (the shared TNTgames bridge) is built in just before this file.
if(window.TNTBridge)TNTBridge.init({game:'city-gridiron'});
function sendFeedback(){if(window.TNTBridge)TNTBridge.feedback();else window.open('https://www.tntgames.fun/feedback?game=city-gridiron','_blank','noopener');}
function fbTop(){return '<button class="btn ghost sm" data-a="feedback">Feedback</button>';}

// ----- ads (only on tntgames.fun once the site switches them on; see tnt-bridge.js) -----
let adBusy=false;
function adThen(name,fn){if(adBusy)return;if(!window.TNTBridge){fn();return;}adBusy=true;TNTBridge.adBreak(name,()=>{adBusy=false;fn();});}
if(window.TNTBridge){
  TNTBridge.on('adstart',()=>{hush();try{if(AC)AC.suspend();}catch(e){}});
  TNTBridge.on('adend',()=>{try{if(AC)AC.resume();}catch(e){}});
  TNTBridge.on('ads',()=>{if(S&&S.user>=0&&!gm&&UI.tab==='roster')render();});}
// Watch an ad for training points: a few times a day, outside Pro career mode.
const AD_TP=2,AD_DAILY=3,AD_K='cityGridiron.ads';
function adLeft(){const d=new Date().toDateString();try{const o=JSON.parse(localStorage.getItem(AD_K)||'{}');return o.d===d?Math.max(0,AD_DAILY-o.n):AD_DAILY;}catch(e){return 0;}}
function adUsed(){const d=new Date().toDateString();try{const o=JSON.parse(localStorage.getItem(AD_K)||'{}');localStorage.setItem(AD_K,JSON.stringify({d,n:(o.d===d?o.n:0)+1}));}catch(e){}}
function adTpHTML(){if(!window.TNTBridge||!TNTBridge.ads||S.mode==='pro')return '';const n=adLeft();
  return '<div class="row"><span class="muted">Bonus: watch a short ad for '+AD_TP+' training points. '+(n?n+' left today.':'Come back tomorrow for more.')+'</span>'+(n?'<button class="btn sm" data-a="adtp">Watch ad · +'+AD_TP+' TP</button>':'')+'</div>';}
function adTp(){if(!window.TNTBridge||!adLeft()||adBusy)return;adBusy=true;
  TNTBridge.rewarded('bonus-tp',()=>{S.tp+=AD_TP;adUsed();S.news.unshift('Bonus: +'+AD_TP+' training points for watching an ad.');save();},
    r=>{adBusy=false;UI.rv='fa';UI.faMsg=r==='viewed'?'+'+AD_TP+' training points. You have '+S.tp+'.':r==='unavailable'?'No ad is ready right now. Try again in a minute.':'';UI.faOk=r==='viewed';render();});}
