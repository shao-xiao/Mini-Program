<template>
  <el-dialog
    :model-value="modelValue"
    title="修改合同起止日期"
    width="min(460px, calc(100vw - 32px))"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p class="contract-number">{{ contract.contractNo }}</p>
    <el-form :model="form" label-position="top" :disabled="saving" @submit.prevent="save">
      <div class="date-fields">
        <el-form-item label="开始日期" required :error="!form.startDate ? '请选择开始日期' : ''">
          <el-date-picker v-model="form.startDate" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="结束日期" required :error="endDateError">
          <el-date-picker v-model="form.endDate" type="date" value-format="YYYY-MM-DD" />
        </el-form-item>
      </div>
      <el-form-item label="修改原因（选填）">
        <el-input v-model="form.changeReason" type="textarea" :rows="2" maxlength="500" show-word-limit />
      </el-form-item>
    </el-form>
    <el-alert v-if="errorText" :title="errorText" type="error" :closable="false" show-icon>
      <el-button v-if="hasConflict" link type="primary" @click="reload">关闭并刷新合同</el-button>
    </el-alert>
    <template #footer>
      <el-button :disabled="saving" @click="emit('update:modelValue', false)">取消</el-button>
      <el-button type="primary" :disabled="!canSave" :loading="saving" @click="save">保存日期</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { requestErrorMessage } from '../../../utils/requestError.js'

const props = defineProps({
  modelValue: Boolean,
  contract: { type: Object, required: true },
  submitHandler: { type: Function, required: true }
})
const emit = defineEmits(['update:modelValue', 'saved', 'reload'])
const form = reactive({ startDate: '', endDate: '', changeReason: '' })
const saving = ref(false)
const errorText = ref('')
const hasConflict = ref(false)

watch(() => props.modelValue, open => {
  if (!open) return
  Object.assign(form, {
    startDate: props.contract.startDate,
    endDate: props.contract.endDate,
    changeReason: ''
  })
  errorText.value = ''
  hasConflict.value = false
}, { immediate: true })

const endDateError = computed(() => {
  if (!form.endDate) return '请选择结束日期'
  return form.startDate && form.endDate < form.startDate ? '结束日期不能早于开始日期' : ''
})
const canSave = computed(() => form.startDate && !endDateError.value && !saving.value &&
  (form.startDate !== props.contract.startDate || form.endDate !== props.contract.endDate))

async function save() {
  if (!canSave.value) return
  saving.value = true
  errorText.value = ''
  hasConflict.value = false
  try {
    const updated = await props.submitHandler(props.contract.id, {
      startDate: form.startDate,
      endDate: form.endDate,
      version: props.contract.version,
      changeReason: form.changeReason.trim() || undefined
    })
    emit('update:modelValue', false)
    emit('saved', updated)
  } catch (error) {
    errorText.value = requestErrorMessage(error, '合同日期保存失败，请重试')
    hasConflict.value = (error?.response?.status ?? error?.code) === 409
  } finally {
    saving.value = false
  }
}

function reload() {
  emit('update:modelValue', false)
  emit('reload')
}
</script>

<style scoped>
.contract-number {
  margin: 0 0 14px;
  color: var(--dhic-text-muted);
  font-size: 12px;
}

.date-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 12px;
}

.date-fields :deep(.el-date-editor.el-input) {
  width: 100%;
}

@media (max-width: 440px) {
  .date-fields {
    grid-template-columns: 1fr;
  }
}
</style>
