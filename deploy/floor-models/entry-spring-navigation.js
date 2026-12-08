(()=>{
// Each configured floor supplies its viewer key, label, building ID and floor ID.
const rows=[];
let panel,key='';

// Map viewer keys to the SHA-256 of their protected model archives.
const sums={};
let warm=null, timer=0, expiry=0, target=null;
const urlFor=r=>'/floor-model-ui-r2/'+r.key+'/viewer.html';
// Viewers are separately deployed documents with their own cached styles.
const stageStylesheet = document.currentScript?.dataset.stageCss;
function createViewerFrame() {
  const frame = document.createElement('iframe');
  if (stageStylesheet) {
    frame.addEventListener('load', () => {
      const head = frame.contentDocument?.head;
      if (!head || head.querySelector('link[data-floor-stage]')) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = stageStylesheet;
      link.dataset.floorStage = '';
      head.append(link);
    });
  }
  return frame;
}
function discard(){
  clearTimeout(timer);clearTimeout(expiry);warm?.frame.remove();warm=null;target=null;
}
function stageFloor(r,button){
  if(target!==r.key || !button.isConnected || !button.matches(':hover,:focus-visible'))return;
  const token=localStorage.getItem('token'), cache=window[Symbol.for('dehui.floor.packs.v2')];
  if(!token)return;
  if(cache?.token!==token || !cache.files.has(sums[r.key])){
    timer=setTimeout(()=>stageFloor(r,button),180);return;
  }
  const frame=createViewerFrame();
  frame.inert=true;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
  frame.style.cssText='position:fixed;left:0;top:105vh;width:'+button.closest('section.directory').clientWidth+'px;height:86vh;border:0;pointer-events:none';
  frame.title=r.label+' 模型预载';frame.src=urlFor(r);document.body.append(frame);
  warm={key:r.key,frame,token};
}
function anticipate(e){
  if(!Element.prototype.moveBefore || navigator.connection?.saveData || e.pointerType==='touch')return;
  const button=e.target.closest?.('.dhic-has-tower .folders .tile');if(!button)return;
  const r=rows.find(r=>r.label===button.querySelector('strong')?.textContent.trim());if(!r)return;
  clearTimeout(expiry);
  if(target===r.key)return;
  discard();target=r.key;timer=setTimeout(()=>stageFloor(r,button),900);
}
document.addEventListener('pointerover',anticipate);
document.addEventListener('pointerout',e=>{
  const button=e.target.closest?.('.dhic-has-tower .folders .tile');
  if(button && !button.contains(e.relatedTarget)){clearTimeout(expiry);expiry=setTimeout(discard,600)}
});
window.addEventListener('pagehide',discard);

function mount(){
 const u=new URL(location.href),head=document.querySelector('section.directory > header.directory-head');
 const matches=rows.filter(r=>u.pathname==='/assets/spaces'&&u.searchParams.get('buildingId')===String(r.buildingId)&&u.searchParams.get('floorId')===String(r.floorId));
 if(!matches.length||!head||!head.parentElement.querySelector('.room-list')){panel?.remove();panel=null;key='';return}
 const r=matches.find(x=>u.hash==='#model-'+x.key)||matches.find(x=>x.key==='roof')||matches[0];
 if(panel?.isConnected&&panel.previousElementSibling===head&&key===r.key)return;
 panel?.remove();panel=document.createElement('section');key=r.key;
 if(matches.length>1){const nav=document.createElement('nav');nav.setAttribute('aria-label','屋顶模型');nav.style.cssText='display:flex;gap:14px;padding:8px 0';for(const item of matches){const a=document.createElement('a');a.href='#model-'+item.key;a.textContent=item.label;if(r===item)a.style.fontWeight='650';nav.append(a)}panel.append(nav)}
 head.after(panel);
 const reuse=warm?.key===r.key && warm.token===localStorage.getItem('token') && warm.frame.isConnected;
 const frame=reuse?warm.frame:createViewerFrame();
 if(reuse){warm=null;panel.moveBefore(frame,null);frame.inert=false;frame.removeAttribute('aria-hidden');frame.removeAttribute('tabindex')}
 else{frame.src=urlFor(r);panel.append(frame)}
 discard();frame.allowFullscreen=true;frame.title=r.label+' 六专业三维模型';frame.style.cssText='display:block;width:100%;height:clamp(590px,86vh,1120px);border:0;background:white';

}
const refreshRoute=()=>requestAnimationFrame(mount)
if(window.navigation)window.navigation.addEventListener('currententrychange',refreshRoute)
else for(const method of ['pushState','replaceState']){const original=history[method];history[method]=function(...args){const result=original.apply(this,args);refreshRoute();return result}}
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});addEventListener('hashchange',mount);addEventListener('popstate',mount);mount()
})()
