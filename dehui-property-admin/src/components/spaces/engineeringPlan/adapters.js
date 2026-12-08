import {sceneData,basementData} from './geometry.js'
import {mountPlan} from './view.js'
import {watchNativeMarkers,watchBasementMarkers} from './markers.js'
import './plan.css'

// Keep the native workbench mounted with its own camera, selection and tabs.
function workbench(native,makeData){
  const oldPosition=native.style.position
  if(getComputedStyle(native).position==='static')native.style.position='relative'
  const overlay=document.createElement('div')
  overlay.className='dh-plan-host'
  overlay.style.cssText='position:absolute;inset:0;z-index:4;min-height:0'
  native.append(overlay)
  const modes=document.createElement('div')
  modes.className='dh-view-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','楼层视图')
  native.before(modes)
  let plan,current='完整图纸'
  for(const label of ['完整图纸','物业分区','工程图']){
    const button=document.createElement('button');button.type='button';button.textContent=label
    button.onclick=()=>show(label);modes.append(button)
  }
  function show(label){
    current=label
    const overlayOn=label!=='完整图纸'
    if(overlayOn&&!plan)plan=mountPlan(overlay,makeData())
    native.toggleAttribute('data-engineering-active',overlayOn)
    for(const child of native.children)if(child!==overlay)child.inert=overlayOn
    overlay.hidden=!overlayOn
    if(overlayOn){plan.mode(label==='物业分区');plan.refresh()}
    for(const button of modes.children)button.setAttribute('aria-pressed',String(button.textContent===label))
  }
  show(current)
  return {show,modes,get enabled(){return current!=='完整图纸'},invalidate(){plan?.destroy();plan=null;show(current)},
    destroy(){native.removeAttribute('data-engineering-active');native.style.position=oldPosition
      for(const child of native.children)if(child!==overlay)child.inert=false
      plan?.destroy();modes.remove();overlay.remove()}}
}
export function attachFloorScene(scene,centers) {
  const doc=document, native=doc.querySelector('#body,.b1main')||doc.querySelector('#stage')?.closest('main')
  const original=doc.querySelector('#drawing,#openDoc')
  if(!native||!original||!doc.querySelector('#tabs'))return
  if(!scene.getObjectByName('建筑底模及共用墙柱')||!scene.getObjectByName('可定位房间'))return
  const meta=window.floorMeta||window.DATA||{}
  const wb=workbench(native,()=>sceneData(scene,meta,centers))
  wb.modes.firstElementChild.addEventListener('click',()=>{
    native.querySelector('.plain-toggle[aria-pressed="true"]')?.click()
  })
  const tabs=doc.querySelector('#tabs')
  function isPlan(){const current=tabs.querySelector('[aria-pressed=true],[aria-selected=true]')||tabs.querySelector('.active');return current?current===tabs.firstElementChild:!window.floorChoice}
  function sync(){
    const plan=isPlan()
    document.body.toggleAttribute('data-services-base',!plan)
    wb.show('完整图纸');wb.modes.hidden=!plan
  }
  watchNativeMarkers(scene,doc.querySelector('#stage'))
  tabs.addEventListener('click',()=>requestAnimationFrame(sync))
  original.addEventListener('click',()=>{if(wb.enabled)wb.show('完整图纸')},true)
  const scope=doc.querySelector('#scope')
  scope?.addEventListener('click',()=>wb.show('完整图纸'),true)
  sync()
}
const basements=new WeakMap()
export function basementUpdate(vnode) {
  const native=vnode.el?.closest?.('.model-workbench')
  if(!native)return
  const p=vnode.props
  let record=basements.get(native)
  if(!record){
    const bar=native.closest('.drawing')?.querySelector('header .views:has(.scope),header .views:last-child')
    if(!bar||!p.geometry?.outline?.length)return
    record={props:p}
    record.wb=workbench(native,()=>basementData(record.props.geometry,record.props.rooms||[],record.props.core))
    record.click=e=>{if(e.target.closest('.scope button'))record.wb.show('完整图纸')}
    bar.addEventListener('click',record.click);record.bar=bar
    basements.set(native,record)
    record.stopMarkers=watchBasementMarkers(native,()=>record.props)
  }else{
    const old=record.props;record.props=p
    if(old.geometry!==p.geometry||old.rooms!==p.rooms||old.core!==p.core)record.wb.invalidate()
  }
}
export function basementRemove(vnode){
  const native=vnode.el?.closest?.('.model-workbench'),record=basements.get(native)
  if(record){record.bar.removeEventListener('click',record.click);record.stopMarkers();record.wb.destroy();basements.delete(native)}
}
