// Display paths are in the existing floor's X/Z coordinate system (metres).
export const colors = {办公:'#dce8ed',会议:'#e4deea',公共:'#ebe6d8',设备:'#dce6dc',卫生间:'#d8e8e6',储物:'#e4e5e5'}
export function category(name) {
  if (/卫生|男卫|女卫|浴室|盥洗|厕所/.test(name)) return '卫生间'
  if (/会议|洽谈|贵宾接待/.test(name)) return '会议'
  if (/库房|储[物藏]|仓库|档案|资料|杂物|垃圾房/.test(name)) return '储物'
  if (/机房|泵房|水池|电间|配电|变电|水井|风井|烟井|设备|消防控制|总机/.test(name)) return '设备'
  if (/办公|高管|总裁|董事|经理|副职|秘书|出纳|管理部|财务|值班|文印/.test(name)) return '办公'
  return '公共'
}
export function bounds(paths) {
  let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity
  for (const path of paths) for (const [x,y] of path) {
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  return {left,top,right,bottom}
}
function signedArea(ring) {
  return ring.reduce((sum,[x,y],i)=>{ const [a,b]=ring[(i+1)%ring.length];return sum+x*b-a*y },0)/2
}
export function roomRow({rings=[],anchor,name,id,number,area,source,status,roomId,fields=[]}) {
  const box=bounds(rings)
  // The display uses even-odd fills; segment contours have no guaranteed winding.
  const measured=rings.reduce((sum,ring)=>{
    const [x,y]=ring[0]
    let holes=0
    for(const other of rings){
      if(other===ring)continue
      let inside=false
      for(let i=0,j=other.length-1;i<other.length;j=i++){
        const [a,b]=other[i],[c,d]=other[j]
        if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside
      }
      if(inside)holes++
    }
    return sum+(holes%2?-1:1)*Math.abs(signedArea(ring))
  },0)
  return {rings,anchor:anchor || [(box.left+box.right)/2,(box.top+box.bottom)/2],box,
    name,id,number,area:Number(area)>0?Number(area):measured||null, measured:!(Number(area)>0),
    source,status,roomId,fields,category:category(name)}
}
export function basementData(geometry,rooms,core) {
  const layers=[]
  function add(type,paths,closed=true){if(paths?.length)layers.push({type,paths,closed})}
  add('floor',[geometry.outline]);add('exterior',[geometry.outline],false)
  add('wall',geometry.walls);add('column',geometry.columns);add('aux',geometry.lines,false)
  add('parking',geometry.bays);add('wall',core?.walls);add('column',core?.columns)
  const rows=rooms.filter(r=>r.points?.length>=3).map(r=>roomRow({
    rings:[r.points],name:r.name,id:r.spaceId||r.catalogId||r.id,number:r.roomNumber,
    roomId:r.roomId,area:r.planAreaM2,source:r.source,fields:r.fields,status:'图面轮廓'
  }))
  return {layers,rooms:rows}
}
// Cancel edges shared by adjacent triangles, then join the surviving edges
// into rings. Holes and disconnected areas survive the plan projection.
export function boundaryRings(edges) {
  const next=new Map()
  for(const [a,b] of edges.values()){
    if(!next.has(a))next.set(a,new Set())
    if(!next.has(b))next.set(b,new Set())
    next.get(a).add(b);next.get(b).add(a)
  }
  const rings=[]
  while(next.size){
    const start=next.keys().next().value, ring=[]
    let at=start
    do{
      ring.push(at.split(',').map(Number))
      const to=next.get(at)?.values().next().value
      if(to==null)break
      next.get(at).delete(to);next.get(to).delete(at)
      if(!next.get(at).size)next.delete(at)
      if(!next.get(to)?.size)next.delete(to)
      at=to
    }while(at!==start && next.has(at))
    if(at===start && ring.length>=3)rings.push(ring)
  }
  return rings
}
function project(mesh) {
  const g=mesh.geometry, pos=g?.getAttribute('position')
  if(!pos)return []
  const matrix=mesh.matrixWorld.elements, indices=g.index
  const count=indices?.count??pos.count
  const vertex=i=>{
    const n=indices?indices.getX(i):i,x=pos.getX(n),y=pos.getY(n),z=pos.getZ(n)
    return [matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12],matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13],matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14]]
  }
  if(mesh.isLineSegments || mesh.isLine){
    const paths=[]
    for(let i=1;i<count;i+=mesh.isLineSegments?2:1)paths.push([vertex(i-1),vertex(i)].map(p=>[p[0],p[2]]))
    return paths
  }
  const edges=new Map()
  for(let i=0;i+2<count;i+=3){
    const [a,b,c]=[vertex(i),vertex(i+1),vertex(i+2)]
    // Up-facing triangles, including tops at different elevations.
    const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    if(ny<=1e-10)continue
    const keys=[a,b,c].map(p=>Number(p[0].toFixed(5))+','+Number(p[2].toFixed(5)))
    for(let k=0;k<3;k++){
      const u=keys[k],v=keys[(k+1)%3];if(u===v)continue
      const edge=u<v?u+'|'+v:v+'|'+u
      if(edges.has(edge))edges.delete(edge);else edges.set(edge,[u,v])
    }
  }
  return boundaryRings(edges)
}
function kind(name) {
  if(/地坪|楼板投影|装修地面/.test(name))return 'floor'
  if(/立面|竖向分格|外观材质/.test(name))return null
  if(/幕墙|外墙|外围护/.test(name))return 'exterior'
  if(/柱|COLUMN/i.test(name))return 'column'
  if(/门|窗|DOOR|WINDOW/i.test(name))return 'door'
  if(/车位/.test(name))return 'parking'
  if(/楼梯|电梯|踏步|器具|洁具/.test(name))return 'aux'
  if(/墙|隔断|隔板|分隔|WALL/i.test(name))return 'wall'
  return 'aux'
}
export function sceneData(scene,meta,centers={}) {
  scene.updateMatrixWorld(true)
  const groups=[]
  scene.traverse(n=>{if(n.name==='建筑底模及共用墙柱'||n.name==='可定位房间')groups.push(n)})
  const arch=groups.find(n=>n.name==='建筑底模及共用墙柱'), spaces=groups.find(n=>n.name==='可定位房间')
  if(!arch||!spaces)return null
  const layers=[]
  function add(n,type){
    if(!type||!n.geometry)return
    const paths=project(n)
    if(paths.length)layers.push({type,paths,closed:!!n.isMesh})
  }
  arch.traverse(n=>add(n,kind(n.userData.name||n.name)))
  // B1 fit-out partitions sit under the room assembly.
  spaces.traverse(n=>{if(/装修隔墙与门/.test(n.name))n.traverse(m=>add(m,'wall'))})
  const fixtures=scene.getObjectByName('固定设施与门')
  for(const item of fixtures?.children||[]){
    const name=item.userData.name||item.name
    if(/门扇|隔间门|电梯厅门|卫生间隔板/.test(name)){
      item.traverse(m=>{if(!/把手/.test(m.name))add(m,name.includes('隔板')?'wall':'door')})
    }
  }
  const rooms=[]
  for(const n of spaces.children){
    const d=n.userData
    if(d.sharedEquipment||(!d.anchor&&!d.floorOrigin&&!d.spaceId&&!d.catalogId))continue
    let rings=[]
    if(d.boundaryStatus==='候选面' && n.isMesh)rings=project(n)
    else n.traverse(m=>{
      if(!m.geometry||rings.length||!/图面轮廓|装修地面|房间地坪/.test(m.name))return
      const paths=project(m)
      if(m.isMesh){rings=paths;return}
      const edges=new Map()
      for(const [a,b] of paths){
        const u=a.map(x=>Number(x.toFixed(5))).join(','),v=b.map(x=>Number(x.toFixed(5))).join(',')
        if(u!==v)edges.set(u<v?u+'|'+v:v+'|'+u,[u,v])
      }
      rings=boundaryRings(edges)
    })
    const id=d.spaceId||d.catalogId, rec=id&&Array.isArray(meta?.rooms)&&meta.rooms.find(r=>r.spaceId===id||r.id===id)
    const name=rec?.name||d.name||d.room||n.name
    rooms.push(roomRow({name,id,rings,anchor:centers[id]||d.anchor||(d.floorOrigin && [d.floorOrigin[0],d.floorOrigin[2]]),
      number:d.roomNumber||rec?.roomNumber,area:d.planAreaM2,roomId:d.roomId??rec?.roomId,
      source:d.source,status:d.boundaryStatus||d.registration}))
  }
  return {layers,rooms}
}
