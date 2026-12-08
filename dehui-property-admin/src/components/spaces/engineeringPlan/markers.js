// All distances are screen pixels. Keep the current selection ahead of landmarks.
function importance(name,area){
  if(/接待前厅|电梯厅|消防控制|变配电|主入口|车库管理/.test(name))return 5
  if(/会议室|开放办公|董事长|总裁办公室|机动车库|泵房/.test(name))return 4
  if(/前室|楼梯|机房|卫生间|办公室/.test(name)||area>=45)return 3
  return 1
}
function survivors(items,ppm,w,h,exactBoxes=false){
  const far=ppm<12,overview=ppm<21
  const gap=far?63:overview?40:12
  const limit=overview?Math.max(2,Math.min(far?6:14,Math.round(w*h/(far?80000:36000)))):Infinity
  const ordered=items.map(item=>({...item,rank:importance(item.name,item.area)}))
    .sort((a,b)=>Number(b.active)-Number(a.active)||b.rank-a.rank||(b.area||0)-(a.area||0))
  const minRank=overview?Math.min(far?4:3,ordered.find(r=>!r.active)?.rank||1):0
  const accepted=[], result=new Set()
  for(const item of ordered){
    if(!item.active&&(item.rank<minRank||accepted.length>=limit))continue
    if(!item.active&&accepted.some(r=>{
      const near=Math.abs(r.x-item.x)<gap && Math.abs(r.y-item.y)<gap*.68
      const overlap=exactBoxes && Math.abs(r.x-item.x)<(r.width+item.width)/2+4 && Math.abs(r.y-item.y)<(r.height+item.height)/2+3
      return near||overlap
    }))continue
    accepted.push(item);result.add(item.el)
  }
  return result
}
// Called before the existing 9F caption placement so suppressed dots, text
// and leaders never reserve space or orphan a line on zoom changes.
export function filterFloorPins(rows,camera,width,height,selection){
  const ppm=Math.abs(camera.projectionMatrix.elements[5])*height/2
  const keep=survivors(rows.map(r=>({el:r.btn,x:r.x,y:r.y,name:r.btn.title,area:r.entry.node.userData.planAreaM2,
    active:r.entry.node===selection||r.btn===document.activeElement})),ppm,width,height)
  for(let i=rows.length-1;i>=0;i--){
    const r=rows[i]
    if(!keep.has(r.btn)){r.btn.hidden=r.leader.hidden=true;rows.splice(i,1)}
  }
}
function nativeRows(nodes){
  return nodes.filter(el=>!el.hidden).map(el=>{
    const rect=el.getBoundingClientRect()
    return {el,name:el.textContent,x:rect.left+rect.width/2,y:rect.top+rect.height/2,
      width:rect.width,height:rect.height,active:el.classList.contains('active')||el===document.activeElement}
  })
}
function markDensity(items,ppm,w,h){
  const keep=survivors(items,ppm,w,h,true)
  for(const row of items)row.el.toggleAttribute('data-density-hidden',!keep.has(row.el))
}
export function watchNativeMarkers(scene,stage){
  const host=stage?.querySelector('#labels')
  if(!host)return
  if(host.querySelector('.room-pin'))return
  const world=scene.parent
  if(!world)return
  const prior=world.onAfterRender
  let previous='',queued=false,view
  world.onAfterRender=function(renderer,sceneObject,camera,...rest){
    prior?.call(this,renderer,sceneObject,camera,...rest)
    view=camera
    if(queued)return
    queued=true
    queueMicrotask(()=>{
      queued=false
      // 9F uses the pre-layout path, including on the first animation frame.
      if(!stage.isConnected||host.querySelector('.room-pin')||document.body.hasAttribute('data-services-base'))return
      const w=stage.clientWidth,h=stage.clientHeight
      const active=host.querySelector('.active')?.textContent||''
      const key=[w,h,active,host.childElementCount,view.zoom,...view.matrixWorld.elements,...view.projectionMatrix.elements].join(',')
      if(key===previous)return
      previous=key
      markDensity(nativeRows(Array.from(host.querySelectorAll('.lab,.tag'))),Math.abs(view.projectionMatrix.elements[5])*h/2,w,h)
    })
  }
}
// B2 exposes screen-projected anchors in its existing label layer. Estimate
// metres-to-pixels from the most widely separated visible room anchors.
export function watchBasementMarkers(native,getProps){
  const host=native.querySelector('.plan-labels')
  if(!host)return ()=>{}
  let frame=0,previous=''
  function update(){
    frame=0
    const nodes=Array.from(host.querySelectorAll('.plan-label'))
    const signature=host.clientWidth+','+host.clientHeight+':'+nodes.filter(el=>!el.hidden).map(el=>el.className+el.style.transform).join(';')
    if(signature===previous)return
    previous=signature
    const props=getProps()
    const items=nativeRows(nodes)
    const features=[...(props.rooms||[]),...(props.garage?.lanes||[]),...(props.garage?.parking||[])]
    const centers=new Map(features.filter(r=>r.points?.length).map(r=>{
      const c=r.points.reduce((s,p)=>[s[0]+p[0],s[1]+p[1]],[0,0])
      return [r.name,c.map(x=>x/r.points.length)]
    }))
    const points=items.filter(r=>centers.has(r.name))
    let length=0,ppm=0
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
      const a=points[i],b=points[j],u=centers.get(a.name),v=centers.get(b.name)
      const d=Math.hypot(u[0]-v[0],u[1]-v[1])
      if(d>length){length=d;ppm=Math.hypot(a.x-b.x,a.y-b.y)/d}
    }
    const outline=props.geometry?.outline||[]
    const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1])
    const fit=Math.min(host.clientWidth/(Math.max(...xs)-Math.min(...xs)),host.clientHeight/(Math.max(...ys)-Math.min(...ys)))
    markDensity(items,ppm||(fit>0&&Number.isFinite(fit)?fit:24),host.clientWidth,host.clientHeight)
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  const observer=new MutationObserver(schedule)
  observer.observe(host,{attributes:true,childList:true,subtree:true,attributeFilter:['hidden','style','class']})
  schedule()
  return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
}
