const survey = { extractionDigest: null, sourceDigest: null, discharges: {}, liftRooms: [] }

export function hasStationSurvey(model) {
  return Boolean(survey.extractionDigest && survey.sourceDigest && model?.version === 2
    && model.extractionDigest === survey.extractionDigest
    && model.sources?.some(source => source.code === 'P301' && source.sha256 === survey.sourceDigest))
}

export const stationMedia = {排水:'#187f8a',冲洗:'#247ba6',通气:'#a07944'}
function route(items, ids, medium) {
  return ids.map(id => {
    const item=items[Math.abs(id)]
    if (item?.kind !== '管段') throw new Error('给排水图元与流路索引不一致')
    return {id:Math.abs(id), medium, points:id<0 ? [...item.points].reverse() : item.points}
  })
}
export function buildStations(model, rooms=[]) {
  if (!hasStationSurvey(model)) return []
  const items=model.items
  const stations=survey.liftRooms.map(record=>{
    const [riser,...output]=record.discharge, [airRiser,...air]=record.air
    const room=rooms.find(r=>r.name===record.name)
    return {...record, kind:'处理间', anchor:items[output[0]].points[0],
      footprint:room?.points, roomFields:room?.fields || [], roomSheet:room?.source,
      outlets:[{id:riser,point:items[riser].points[0],medium:'排水'},{id:airRiser,point:items[airRiser].points[0],medium:'通气'}],
      runs:[...route(items,output,'排水'),...route(items,record.rinse,'冲洗'),...route(items,air,'通气')]}
  })
  for (const item of items.filter(i=>i.kind==='集水坑')) {
    const [riser,...output]=survey.discharges[item.name]
    stations.push({...item, kind:'集水坑', machine:'潜水排污泵',anchor:item.points[0],model:item.pump,
      performance:item.flow+' T/h · '+item.head+' m · '+item.power+' kW',
      outlet:item.connection.riser, outlets:[{id:riser,point:items[riser].points[0],medium:'排水'}],
      runs:route(items,output,'排水')})
  }
  return stations
}
