import { equipmentIllustrationKind } from './equipmentIllustrations.js'

const collator = new Intl.Collator('zh-CN', { numeric: true })
const ledgerFolderKeys = ['DRAINAGE', 'FIRE', 'VENTILATION', 'MEP', 'HVAC', 'KITCHEN']
const folderSections = [
  ['楼宇机电', '建筑运行、能源供应与给排水', ['ELEVATOR', 'HVAC', 'POWER', 'WATER', '通风与净化', '照明']],
  ['安全与通行', '消防防护、出入管理与车辆充电', ['FIRE', 'SECURITY', '出入口设施', '充电设施']],
  ['厨房设备', '从备料、烹饪到供餐与清洁', ['工作台与储物', '制冷与制冰', '热厨与蒸烤', '备餐与保温', '清洗与消毒', '回收与转运']]
]

export function sectionFolders(folders) {
  const byKey = new Map(folders.map(folder => [folder.key, folder]))
  const sections = []
  const hasLedgerCategories = ledgerFolderKeys.some(key => key !== 'FIRE' && key !== 'HVAC' && byKey.has(key))
  const definitions = hasLedgerCategories ? [['设备分类', '', ledgerFolderKeys], ...folderSections] : folderSections
  for (const [label, description, keys] of definitions) {
    const items = keys.map(key => byKey.get(key)).filter(Boolean)
    if (items.length) sections.push({ label, description, items })
    for (const key of keys) byKey.delete(key)
  }
  const pending = byKey.get('待确认')
  byKey.delete('待确认')
  if (byKey.size) sections.push({ label: '其他设备类型', description: '按台账登记类型浏览', items: [...byKey.values()] })
  if (pending) sections.push({ label: '待核对设备', description: '现有资料尚不能确定类型', items: [pending] })
  return sections
}

const types = {
  faucet: ['水龙头', '取水与冲洗'],
  sink: ['水槽与盆台', '清洗食材、餐具及双手'],
  purifier: ['净化设备', '过滤或净化处理'],
  heater: ['热水设备', '加热和供应热水'],
  dishwasher: ['机械清洗设备', '机械清洗食材或餐具'],
  disinfect: ['消毒柜', '器具消毒'],
  hygieneLamp: ['消毒与灭虫灯具', '环境卫生与虫害控制'],
  worktable: ['工作台', '物料整理与操作'],
  'work-cabinet': ['工作柜', '操作与柜内收纳'],
  shelf: ['层架与货架', '物料分层存放'],
  plate: ['连接板件', '台面连接与补位'],
  oven: ['蒸烤设备', '蒸制与烘烤'],
  range: ['炉灶', '灶面烹饪'],
  fridge: ['冷藏冷冻柜', '低温储存'],
  'ice-maker': ['制冰机', '制取冰块'],
  'rice-pail': ['保温饭桶', '米饭保温'],
  'soup-pail': ['保温汤桶', '汤品保温'],
  'serving-counter': ['发餐柜', '餐食保温与分发'],
  'warming-lamp': ['保温灯', '供餐区辅助保温'],
  'glass-guard': ['玻璃挡罩', '供餐台面防护'],
  returnWindow: ['回收窗口', '餐盘回收交接'],
  cart: ['推车', '物品周转与运输'],
  bin: ['收集桶', '废弃物收集'],
  fan: ['风机与送排风设备', '空气输送与换气'],
  hood: ['集气与排烟罩', '收集油烟或蒸汽'],
  silencer: ['消声设备', '降低风道噪声'],
  control: ['控制箱柜', '电气控制与配电'],
  ac: ['空调设备', '室内空气调节'],
  pump: ['泵组', '液体输送与增压'],
  separator: ['分离设备', '油水分离处理'],
  hydrant: ['消火栓箱', '消防取水与初期灭火'],
  'fire-unit': ['灭火装置', '火灾防护'],
  elevator: ['电梯', '楼层间垂直运输'],
  bollard: ['升降路桩', '车辆出入控制'],
  'revolving-door': ['旋转门', '建筑出入口通行'],
  'ev-charger': ['充电桩', '电动车辆充电'],
  solar: ['光伏组件', '太阳能发电'],
  inverter: ['逆变器', '电能转换'],
  transformer: ['变压器', '配电电压转换'],
  light: ['照明设备', '区域照明'],
  display: ['显示屏', '现场信息展示'],
  camera: ['摄像设备', '现场视频采集'],
  'network-rack': ['网络机柜', '网络设备安装与收纳'],
  'network-switch': ['交换机', '网络数据交换'],
  record: ['其他在册设备', '按档案名称查阅']
}

const functionalGroups = {
  DRAINAGE: [
    ['污废水抽排', /排污泵/],
    ['污水提升', /提升/],
    ['餐饮油水分离', /油水分离/]
  ],
  FIRE: [
    ['消防供水与稳压', /消防泵|喷淋泵|稳压/],
    ['消火栓设施', /消火栓/],
    ['气体灭火', /气体灭火|七氟丙烷/],
    ['楼梯间与前室加压送风', /加压送风/],
    ['消防补风', /补风/],
    ['消防排烟', /排烟/]
  ],
  VENTILATION: [
    ['新风与热回收', /新风|热回收/],
    ['车库平战两用通风', /车库.*兼消防/],
    ['变电站事故通风', /变电站.*灭火后/],
    ['配电与机房通风', /排气扇|机房|配电|强电间|消控室|泵房/],
    ['厨房与餐厅送排风', /餐厅|厨房/],
    ['卫生与环保排风', /卫生[间问]|垃圾房|污水/],
    ['车库与办公空间通风', /车库|房[间问]|过厅|值班室/]
  ],
  MEP: [
    ['配电与变压', /变压器/],
    ['光伏发电与并网', /光伏|逆变器/],
    ['车辆充电', /充电桩|特来电/],
    ['电梯运输', /电梯/],
    ['建筑出入口', /旋转门/],
    ['照明与信息显示', /照明|显示屏/]
  ],
  HVAC: [
    ['室内末端', /内机/, '由地下层到地上层'],
    ['室外机组', /外机/]
  ],
  KITCHEN: [
    ['工作台与储物', /工作[台柜]|货架|层架|仓架|挂墙|[碗碟件]柜|补角板/],
    ['食材清洗与备料', /理鱼台|洗米机/],
    ['冷藏冷冻与制冰', /冰箱|冷藏|冷冻|制冰/],
    ['烹饪与蒸烤', /燃气|电磁|蒸烤箱|煮[面汤]|炉|灶/],
    ['保温与供餐', /保温|发餐|售卖台/],
    ['供水与水槽', /水龙头|龙头|盆[台柜]|洗手池|热水器|开水器|净水器/],
    ['洗碗与餐具清洁', /洗碗机(?!.*罩)|洁碟台|污碟台|残菜台/],
    ['消毒与虫害控制', /消毒|灭蝇灯/],
    ['油烟净化与通风', /新风|排风|烟罩|集气罩|净化器|风幕机|风机控制箱/],
    ['厨房灭火', /灭火系统/],
    ['回收与废弃物处理', /回收|推车|平板车|垃圾桶|油水分离/]
  ]
}

function floorRank(location) {
  const floor = String(location || '').trim().toUpperCase()
  if (/^B\d+$/.test(floor)) return -Number(floor.slice(1))
  if (/^\d+F$/.test(floor)) return Number(floor.slice(0, -1))
  return Number.MAX_SAFE_INTEGER
}

function sectionByFunction(rows, hasCustomSort, folderKey, sortByText) {
  const rules = functionalGroups[folderKey]
  if (!rules) return null
  const sections = [...rules, ['其他在册设备', /./]].map(([label, pattern, description]) => (
    { label, pattern, description, items: [] }
  ))
  for (const row of rows) {
    const name = String(row.equipmentName || '').normalize('NFKC').replace(/\s+/g, '')
    const section = sections.find(group => group.pattern.test(name)) || sections.at(-1)
    section.items.push(row)
  }
  return sections.filter(section => section.items.length).map(({ label, description, items }) => {
    if (!hasCustomSort) items.sort((a, b) => (
      (folderKey === 'HVAC' ? floorRank(a.location) - floorRank(b.location) : 0)
      || sortByText(a.equipmentName || '', b.equipmentName || '')
      || sortByText(a.equipmentCode || '', b.equipmentCode || '')
      || sortByText(String(a.id), String(b.id))
    ))
    return { label, description, items }
  })
}

function recordKind(row) {
  const name = row.equipmentName || ''
  if (/消毒灯|灭蝇灯/.test(name)) return 'hygieneLamp'
  if (/回收窗口/.test(name)) return 'returnWindow'
  return equipmentIllustrationKind(name)
}

export function sectionRecords(rows, hasCustomSort, folderKey) {
  const functionalSections = sectionByFunction(rows, hasCustomSort, folderKey, collator.compare)
  if (functionalSections) return functionalSections

  const groups = new Map()
  for (const row of rows) {
    const kind = recordKind(row)
    if (!groups.has(kind)) groups.set(kind, [])
    groups.get(kind).push(row)
  }
  return Object.entries(types).filter(([kind]) => groups.has(kind)).map(([kind, [label, description]]) => {
    const items = groups.get(kind)
    if (!hasCustomSort) items.sort((a, b) => collator.compare(a.equipmentName || '', b.equipmentName || '')
      || collator.compare(a.equipmentCode || '', b.equipmentCode || '')
      || collator.compare(String(a.id), String(b.id)))
    return { label, description, items }
  })
}

export function pageSections(sections, page, size) {
  const start = (page - 1) * size
  const end = start + size
  const result = []
  let offset = 0
  for (const section of sections) {
    const total = section.items.length
    if (offset < end && offset + total > start) {
      const items = section.items.slice(Math.max(0, start - offset), end - offset)
      result.push({ ...section, total, items })
    }
    offset += total
  }
  return result
}
