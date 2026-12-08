import {bounds,boundaryRings} from './geometry.js'

export function makePath(paths,closed) {
  const path=new Path2D()
  for(const ring of paths){
    if(!ring?.length)continue
    path.moveTo(...ring[0]);for(let i=1;i<ring.length;i++)path.lineTo(...ring[i])
    if(closed)path.closePath()
  }
  return path
}
export function prepare(data) {
  for(const layer of data.layers)layer.path=makePath(layer.paths,layer.closed)
  const box=bounds(data.layers.flatMap(layer=>layer.paths))
  const w=box.right-box.left,h=box.bottom-box.top
  if(!(w>0&&h>0))throw Error('楼层缺少可投影的建筑轮廓')
  const rate=Math.min(15,1600/Math.max(w,h)), ox=box.left-1,oy=box.top-1
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil((w+2)*rate);canvas.height=Math.ceil((h+2)*rate)
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),cols=canvas.width,rows=canvas.height
  ctx.setTransform(rate,0,0,rate,-ox*rate,-oy*rate)
  for(const layer of data.layers.filter(l=>l.type!=='floor')){
    ctx.lineWidth=layer.type==='aux'?.045:.10
    if(layer.closed&&layer.type!=='parking')ctx.fill(layer.path,'evenodd')
    ctx.stroke(layer.path)
  }
  const pixels=ctx.getImageData(0,0,cols,rows).data
  const blocked=new Uint8Array(cols*rows)
  for(let i=0;i<blocked.length;i++)blocked[i]=pixels[4*i+3]>40
  const cell=(x,y)=>Math.floor((y-oy)*rate)*cols+Math.floor((x-ox)*rate)
  // Bridge short, collinear jamb gaps in the hit-test mask only. Keep real
  // openings untouched in the drawing and in the text-obstruction mask.
  const barriers=blocked.slice()
  function closeDoorGaps(length, start, step){
    const support=Math.ceil(rate*.32), maxGap=Math.ceil(rate*1.45)
    let run=0,last=-1
    for(let n=0;n<length;n++){
      const i=start+n*step
      if(!blocked[i]){
        if(run>=support)last=n-1
        run=0;continue
      }
      run++
      if(run===support&&last>=0){
        const end=n-run+1
        if(end-last-1<=maxGap)for(let k=last+1;k<end;k++)barriers[start+k*step]=1
        last=-1
      }
    }
  }
  for(let y=0;y<rows;y++)closeDoorGaps(cols,y*cols,1)
  for(let x=0;x<cols;x++)closeDoorGaps(rows,x,cols)
  const anchors=new Map()
  for(const r of data.rooms){
    if(!r.anchor?.every(Number.isFinite))continue
    const i=cell(...r.anchor);anchors.set(i,(anchors.get(i)||0)+1)
  }
  // Recover only a closed single-room pocket with corroborating drawing area.
  // This transient mask is never written back to the model or room registry.
  const components=new Int32Array(blocked.length),queue=new Int32Array(blocked.length)
  let component=0
  for(const room of data.rooms){
    if(room.rings.length||!room.anchor)continue
    const seed=cell(...room.anchor)
    if(seed<0||seed>=blocked.length||barriers[seed]||components[seed])continue
    let size=1,refs=0,edge=false
    components[seed]=++component;queue[0]=seed
    for(let j=0;j<size;j++){
      const i=queue[j],x=i%cols
      refs+=anchors.get(i)||0
      if(!x||x===cols-1||i<cols||i>=blocked.length-cols){edge=true;continue}
      for(const k of [i-1,i+1,i-cols,i+cols]){
        if(!barriers[k]&&!components[k]){components[k]=component;queue[size++]=k}
      }
    }
    const footprint=size/(rate*rate)
    if(edge||refs!==1||footprint<1.5||footprint>650)continue
    if(room.area&&(footprint/room.area<.78||footprint/room.area>1.22))continue
    const edges=new Map()
    for(let j=0;j<size;j++){
      const i=queue[j],x=i%cols,y=Math.floor(i/cols)
      function line(dx,dy,ex,ey){const a=[x+dx,y+dy].join(','),b=[x+ex,y+ey].join(',');edges.set(a+'|'+b,[a,b])}
      if(components[i-cols]!==component)line(0,0,1,0)
      if(components[i+1]!==component)line(1,0,1,1)
      if(components[i+cols]!==component)line(1,1,0,1)
      if(components[i-1]!==component)line(0,1,0,0)
    }
    room.rings=boundaryRings(edges).map(r=>r.map(([x,y])=>[x/rate+ox,y/rate+oy]))
    room.status=room.area?'图面显示围合（墙线与图注面积校核）':'图面显示围合（墙线与单一房名）'
    if(!room.area)room.area=footprint
    room.box=bounds(room.rings)
  }
  for(const room of data.rooms)room.path=makePath(room.rings,true)
  return {box,blocked(x,y){const i=cell(x,y);return !!blocked[i]}}
}
