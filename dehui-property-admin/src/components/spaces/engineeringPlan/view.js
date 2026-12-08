import {colors} from './geometry.js'
import {prepare} from './layout.js'

function element(tag, parent, className, text) {
  const el=document.createElement(tag)
  if(className)el.className=className
  if(text!=null)el.textContent=text
  parent.append(el)
  return el
}
function button(parent,text,action,title){
  const el=element('button',parent,'',text)
  el.type='button';el.onclick=action
  if(title){el.title=title;el.setAttribute('aria-label',title)}
  return el
}
export function mountPlan(host,data) {
  const index=prepare(data), b=index.box
  const root=element('section',host,'dh-plan')
  root.setAttribute('aria-label','楼层二维底图')
  const bar=element('div',root,'plan-bar'),controls=element('div',bar,'plan-group')
  const names=button(controls,'房名',()=>{labels=!labels;layer.hidden=!labels;names.setAttribute('aria-pressed',String(labels));schedule()},'显示或隐藏房名')
  names.setAttribute('aria-pressed','true')
  button(controls,'−',()=>zoomAt(.8),'缩小');button(controls,'＋',()=>zoomAt(1.25),'放大')
  button(controls,'整层',()=>{zoom=1;dx=dy=angle=0;schedule()},'恢复整层视图')
  const content=element('div',root,'plan-content'),plot=element('div',content,'plan-plot')
  const canvas=element('canvas',plot),ctx=canvas.getContext('2d')
  const layer=element('div',plot,'plan-names'),side=element('aside',content,'plan-detail')
  const legend=element('div',root,'plan-key')
  for(const [label,c] of Object.entries(colors))element('span',legend,'',label).style.setProperty('--zone',c)
  let manage=false,labels=true,zoom=1,dx=0,dy=0,angle=0,scale=1,matrix=new DOMMatrix(),inv=matrix
  let frame=0,selected=null,hover=null,drag=null,dead=false
  const contacts=new Map()
  side.hidden=true
  const rooms=data.rooms.filter(r=>r.anchor?.every(Number.isFinite))
  const sorted=[...rooms].sort((a,b)=>(b.area||0)-(a.area||0))
  for(const r of rooms){
    r.label=button(layer,r.name,()=>choose(r));r.label.setAttribute('aria-label',r.name);r.label.dataset.spaceId=r.id||'';r.label.dataset.boundary=r.rings.length?(r.status||'图面轮廓'):'点位'
    r.label.onfocus=()=>highlight(r);r.label.onblur=()=>highlight(null)
  }
  function schedule(){if(!dead&&!frame)frame=requestAnimationFrame(draw)}
  function mode(value){
    manage=value
    legend.hidden=!value;schedule()
  }
  function choose(room){
    selected=room;side.replaceChildren();side.hidden=!room
    if(room){
      const close=button(side,'×',()=>choose(null),'关闭房间详情')
      element('h3',side,'',room.name)
      const dl=element('dl',side)
      const pairs=[['功能分类',room.category],['房间编号',room.number],['空间标识',room.id],
        ['业务房间 ID',room.roomId],[room.measured?'图面量取面积':'图注面积',room.area && formatArea(room.area)],
        ['图纸来源',room.source],['边界依据',room.rings.length?room.status||'模型轮廓':'仅有定位点'],...room.fields]
      for(const [k,v] of pairs)if(v!=null&&v!==''){element('dt',dl,'',k);element('dd',dl,'',v)}
      close.focus({preventScroll:true})
    }
    schedule()
  }
  function formatArea(a){return Number(a.toFixed(2))+' m²'}
  function highlight(r){if(hover!==r){hover=r;plot.style.cursor=r?'pointer':'grab';schedule()}}
  function at(x,y){return inv.transformPoint({x,y})}
  function hit(x,y){
    const p=at(x,y)
    ctx.save();ctx.resetTransform()
    const r=[...sorted].reverse().find(r=>r.rings.length&&ctx.isPointInPath(r.path,p.x,p.y,'evenodd'))
    ctx.restore();return r||rooms.find(room=>!room.rings.length && Math.hypot(p.x-room.anchor[0],p.y-room.anchor[1])<Math.min(.75,10/scale))
  }
  function local(e){const rect=plot.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top]}
  function zoomAt(f,x=plot.clientWidth/2,y=plot.clientHeight/2){
    const next=Math.min(24,Math.max(.5,zoom*f)),ratio=next/zoom
    dx=(x-plot.clientWidth/2)*(1-ratio)+dx*ratio;dy=(y-plot.clientHeight/2)*(1-ratio)+dy*ratio
    zoom=next;schedule()
  }
  plot.onwheel=e=>{e.preventDefault();const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?plot.clientHeight:1)
    zoomAt(Math.exp(-Math.max(-140,Math.min(140,d))*.002),...local(e))}
  plot.oncontextmenu=e=>e.preventDefault()
  plot.onpointerdown=e=>{
    if(e.button!==0&&e.button!==2)return
    const p=local(e);contacts.set(e.pointerId,p)
    drag={p,start:p,button:e.button,moved:false,touch:e.pointerType==='touch',label:e.target.closest('.plan-names button')}
    plot.setPointerCapture(e.pointerId)
  }
  plot.onpointermove=e=>{
    const p=local(e),previous=contacts.get(e.pointerId)
    if(!drag||!previous){
      const label=e.target.closest('.plan-names button')
      highlight(label?rooms.find(r=>r.label===label):hit(...p));return
    }
    contacts.set(e.pointerId,p)
    if(contacts.size===2){
      const other=[...contacts.entries()].find(([id])=>id!==e.pointerId)[1]
      const old=Math.hypot(previous[0]-other[0],previous[1]-other[1]),now=Math.hypot(p[0]-other[0],p[1]-other[1])
      if(old>2)zoomAt(now/old,(other[0]+p[0])/2,(other[1]+p[1])/2)
      drag.moved=true
    }else{
      if(Math.hypot(p[0]-drag.start[0],p[1]-drag.start[1])>3)drag.moved=true
      if(drag.moved){
        if(drag.button===2||drag.touch){dx+=p[0]-previous[0];dy+=p[1]-previous[1]}
        else angle+=(p[0]-previous[0])*.35
        schedule()
      }
    }
  }
  plot.onpointerleave=()=>{if(!drag)highlight(null)}
  plot.onpointerup=e=>{
    if(!drag)return
    if(!drag.moved&&drag.button===0)choose(drag.label?rooms.find(r=>r.label===drag.label):hit(...local(e)))
    contacts.delete(e.pointerId);if(!contacts.size)drag=null;else drag.moved=true
  }
  plot.onpointercancel=e=>{contacts.delete(e.pointerId);if(!contacts.size)drag=null}
  root.onkeydown=e=>{if(e.key==='Escape'&&selected)choose(null)}
  function draw(){
    frame=0
    const w=plot.clientWidth,h=plot.clientHeight
    if(!w||!h)return
    const dpi=Math.min(2,window.devicePixelRatio||1)
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
      canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)
    }
    scale=Math.min((w-28)/(b.right-b.left),(h-26)/(b.bottom-b.top))*zoom
    if(scale<=0)return
    matrix=new DOMMatrix().translate(w/2+dx,h/2+dy).rotate(angle).scale(scale).translate(-(b.left+b.right)/2,-(b.top+b.bottom)/2)
    inv=matrix.inverse();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(new DOMMatrix().scale(dpi).multiply(matrix))
    const styles={floor:['#f5f7f8','#788991',1.5],exterior:['#617079','#52616b',1.65],
      wall:['#66767d','#52616b',.8],column:['#607079','#52616b',.8],door:['#afb9bd','#91a0a5',.55],aux:['#c7ced0','#bbc5c9',.45],parking:[null,'#b9c4c9',.6]}
    function paint(l){
      const [fill,stroke,width]=styles[l.type];ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=width/scale
      if(l.closed&&fill)ctx.fill(l.path,'evenodd');ctx.stroke(l.path)
    }
    for(const l of data.layers)if(l.type==='floor')paint(l)
    for(const r of sorted)if(r.rings.length&&(manage||r===selected||r===hover)){
      ctx.fillStyle=r===selected?'#c8e2f0':r===hover?'#dbeaf0':colors[r.category];ctx.fill(r.path,'evenodd')
    }
    for(const l of data.layers)if(l.type!=='floor')paint(l)
    for(const r of [hover,selected])if(r?.rings.length){
      ctx.strokeStyle=r===selected?'#287fa8':'#6a9cb0';ctx.lineWidth=(r===selected?2.3:1.4)/scale;ctx.stroke(r.path)
    }
    ctx.resetTransform();placeNames(w,h)
  }
  function placeNames(w,h){
    const used=[],order=selected?[selected,...sorted.filter(r=>r!==selected)]:sorted
    for(const r of order){
      const el=r.label,area=r.area||24
      el.hidden=true
      if(!labels||((area<16&&zoom<1.45)||(area<6&&zoom<2.2))&&r!==selected)continue
      const font=Math.max(10,Math.min(16,10+Math.log2(Math.max(1,area/10))*1.45))
      const number=r.number||r.id
      const lines=[r.name]
      if(zoom>=1.8&&number)lines.push(String(number))
      if(zoom>=2.6&&r.area)lines.push(formatArea(r.area))
      ctx.font='500 '+font+'px "PingFang SC","Microsoft YaHei",system-ui,sans-serif'
      // Try the full annotation first, then retain just the name if a doorway
      // or the room footprint limits the available space.
      let wrapped=false
      while(lines.length){
        const tw=Math.max(...lines.map(s=>ctx.measureText(s).width))+3,th=font*1.3*lines.length
        const anchor=matrix.transformPoint({x:r.anchor[0],y:r.anchor[1]})
        let slot
        const radius=r.rings.length?Math.min(5,Math.sqrt(area)*.48):Math.min(1.35,Math.sqrt(area)*.17)
        for(const f of [0,.25,.5,.75,1]){
          for(const [vx,vy] of [[0,-1],[0,1],[-1,0],[1,0],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]]){
            const x=anchor.x+vx*radius*f*scale,y=anchor.y+vy*radius*f*scale
            const left=x-tw/2,right=x+tw/2,top=y-th/2,bottom=y+th/2
            if(left<3||right>w-3||top<3||bottom>h-3||used.some(q=>left<q[2]+5&&right>q[0]-5&&top<q[3]+3&&bottom>q[1]-3))continue
            let safe=true
            for(let i=0;i<=Math.ceil(tw/3)&&safe;i++)for(let j=0;j<=Math.ceil(th/3)&&safe;j++){
              const sx=left+Math.min(tw,i*3),sy=top+Math.min(th,j*3)
              const wx=inv.a*sx+inv.c*sy+inv.e,wy=inv.b*sx+inv.d*sy+inv.f
              safe=!index.blocked(wx,wy)&&(!r.rings.length||ctx.isPointInPath(r.path,wx,wy,'evenodd'))
            }
            if(safe){slot=[left,top,right,bottom,x,y];break}
          }
          if(slot)break
        }
        if(slot){
          el.toggleAttribute('data-focused',r===hover||r===selected)
          used.push(slot);const text=lines.join('\n');if(el.textContent!==text)el.textContent=text
          Object.assign(el.style,{left:slot[4]+'px',top:slot[5]+'px',fontSize:font+'px'});el.hidden=false;break
        }
        if(wrapped)break
        if(lines.length===1&&r.name.length>=5){
          const note=r.name.indexOf('（')
          const cut=note>1?note:Math.ceil(r.name.length/2)
          lines.splice(0,1,r.name.slice(0,cut),r.name.slice(cut))
          wrapped=true
        }else lines.pop()
      }
    }
  }
  const resize=new ResizeObserver(schedule);resize.observe(plot);mode(false)
  return {root,mode,refresh:schedule,destroy(){dead=true;cancelAnimationFrame(frame);resize.disconnect();root.remove()}}
}
