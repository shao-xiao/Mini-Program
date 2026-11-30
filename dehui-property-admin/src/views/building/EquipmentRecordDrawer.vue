<template>
  <el-drawer v-model="visible" title="设备档案" size="min(540px, 96vw)" @closed="returnToList">
    <template v-if="record">
      <div class="record-heading" aria-live="polite" aria-atomic="true">
        <h3>{{ record.equipmentName || record.equipmentCode || '未命名设备' }}</h3>
        <StatusDisplay :value="record.status" :label="status?.label" :tone="status?.tone" />
      </div>
      <section v-for="section in sections" :key="section.title" class="record-section">
        <h4>{{ section.title }}</h4>
        <dl class="record-fields">
          <div v-for="field in section.fields" :key="field.key || field.label">
            <dt>{{ field.label }}</dt>
            <dd>
              <CustomFieldValueDisplay v-if="field.files" :field="field" :value="field.value" mode="detail" />
              <CellRenderer v-else-if="field.key" :row="record" :field="field" />
              <template v-else>{{ field.value }}</template>
            </dd>
          </div>
        </dl>
      </section>
    </template>
    <template #footer>
      <nav v-if="record" class="record-navigation" aria-label="浏览本页设备">
        <span>本页 {{ index + 1 }} / {{ rows.length }}</span>
        <div>
          <el-button :icon="ArrowLeft" :disabled="index === 0" @click="recordId = rows[index - 1].id">上一台</el-button>
          <el-button :disabled="index === rows.length - 1" @click="recordId = rows[index + 1].id">
            下一台<el-icon class="el-icon--right"><ArrowRight /></el-icon>
          </el-button>
        </div>
      </nav>
    </template>
  </el-drawer>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import CellRenderer from '../../components/CellRenderer.vue'
import CustomFieldValueDisplay from '../../components/workspace/CustomFieldValueDisplay.vue'
import { normalizeCustomFieldType } from '../../utils/customFieldSchema'
import { normalizeCustomFieldFiles } from '../../utils/customFieldValues'
import StatusDisplay from '../../components/StatusDisplay.vue'
import { equipmentImportCustomFields, equipmentStatusOptions, equipmentTypeOptions } from '../../workspaceConfigs/equipment'
import { getEquipmentCategory } from '../../utils/equipmentFolders'

const props = defineProps({
  rows: { type: Array, required: true },
  customFields: { type: Array, default: () => [] }
})
const emit = defineEmits(['active-record-change'])
const recordId = ref(null)
const visible = ref(false)
let opener

const index = computed(() => props.rows.findIndex(row => row.id === recordId.value))
const record = computed(() => props.rows[index.value])
const status = computed(() => equipmentStatusOptions.find(option => option.value === record.value?.status))
const hasValue = value => value != null && value !== '' && (!Array.isArray(value) || value.length > 0)
const field = (label, value, type) => ({ label, value, type, files: Boolean(type) })
const sections = computed(() => {
  const row = record.value
  if (!row) return []
  const type = equipmentTypeOptions.find(option => option.value === row.equipmentType)
  const originalType = type?.label || row.equipmentType || '未分类'
  const category = getEquipmentCategory(row)
  const definitions = new Map([...equipmentImportCustomFields, ...props.customFields].map(item => [item.key, item]))
  const customFields = Object.entries(row.customFields || {})
    .filter(([, value]) => hasValue(value))
    .map(([key, value]) => {
      const definition = definitions.get(key) || { key, label: key, custom: true }
      const type = normalizeCustomFieldType(definition.type || definition.fieldType)
      return { ...definition, value, files: type === 'image' || type === 'attachment' }
    })
  return [
    { title: '登记信息', fields: [
      field('设备编号', row.equipmentCode),
      field('设备类型', originalType),
      ...(category.label === originalType ? [] : [field('归档分类', category.label), field('归类依据', category.source)]),
      field('所属空间', [row.buildingName, row.floorName, row.roomCode].filter(Boolean).join(' / ')),
      field('位置', row.location)
    ] },
    { title: '规格与维保', fields: [
      field('厂家', row.manufacturer),
      field('型号', row.model),
      field('序列号', row.serialNo),
      field('安装日期', row.installDate),
      field('使用年限', row.serviceLifeYears != null ? `${row.serviceLifeYears} 年` : null),
      field('责任部门', row.responsibleDepartment),
      field('负责人', row.responsibleUserName),
      ...customFields
    ] },
    { title: '备注与资料', fields: [
      field('备注', row.remark),
      field('图片', normalizeCustomFieldFiles(row.imageFileIds), 'image'),
      field('附件', normalizeCustomFieldFiles(row.attachmentFileIds), 'attachment')
    ] }
  ].map(section => ({ ...section, fields: section.fields.filter(item => item.key || hasValue(item.value)) }))
    .filter(section => section.fields.length)
})

function open(id, trigger) {
  opener = trigger
  recordId.value = id
  visible.value = index.value >= 0
}

function returnToList() {
  recordId.value = null
  if (opener?.isConnected) opener.focus({ preventScroll: true })
  opener = null
}

watch(record, current => { if (!current) visible.value = false })
watch(() => visible.value ? record.value?.id ?? null : null, id => emit('active-record-change', id))
defineExpose({ open })
</script>

<style scoped>
.record-heading, .record-navigation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.record-heading { align-items: baseline; padding-bottom: 16px; }
.record-heading h3 { margin: 0; color: var(--dhic-text-primary); font-size: 1.15rem; overflow-wrap: anywhere; }
.record-section + .record-section { margin-top: 18px; }
.record-section h4 { margin: 0 0 3px; font-size: .875rem; color: var(--dhic-text-primary); }
.record-fields { margin: 0; }
.record-fields > div {
  display: grid;
  grid-template-columns: 6em minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--dhic-border-color-light);
}
.record-fields dt, .record-navigation > span { color: var(--dhic-text-secondary); }
.record-fields dd { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.record-navigation { flex-wrap: wrap; }
.record-navigation > span { font-size: .8125rem; font-variant-numeric: tabular-nums; }
@media (pointer: coarse) {
  .record-navigation .el-button { min-height: 44px; }
}
</style>
