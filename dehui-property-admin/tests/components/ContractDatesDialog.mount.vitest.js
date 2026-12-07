import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { describe, expect, it, vi } from 'vitest'
import ContractDatesDialog from '../../src/views/tenant/workspace/ContractDatesDialog.vue'
import TenantWorkspaceDetails from '../../src/views/tenant/workspace/TenantWorkspaceDetails.vue'
import { elementStubs } from './elementStubs.js'

const contract = {
  id: 8, contractNo: 'HT-8', status: 'ACTIVE', version: 0,
  startDate: '2026-01-01', endDate: '2026-12-31'
}

function mountDialog(submitHandler) {
  return mount(ContractDatesDialog, {
    props: { modelValue: true, contract, submitHandler },
    global: { plugins: [ElementPlus], stubs: elementStubs() }
  })
}
function button(wrapper, text) {
  return wrapper.findAll('button').find(item => item.text() === text)
}

describe('租户档案合同日期', () => {
  it('shows the overview action for editable statuses and update permission', async () => {
    const wrapper = mount(TenantWorkspaceDetails, {
      props: { contract, tenant: { id: 1 }, canUpdateContract: false },
      global: { plugins: [ElementPlus], stubs: { ...elementStubs(), WorkspaceDataGrid: true } }
    })
    const selector = 'button[aria-label="修改合同起止日期"]'
    expect(wrapper.find(selector).exists()).toBe(false)
    await wrapper.setProps({ canUpdateContract: true })
    await wrapper.get(selector).trigger('click')
    expect(wrapper.emitted('edit-contract-dates')).toEqual([[contract]])
    await wrapper.setProps({ contract: { ...contract, status: 'DRAFT' } })
    expect(wrapper.find(selector).exists()).toBe(true)
    for (const status of ['PENDING_APPROVAL', 'SUSPENDED', 'EXPIRED', 'TERMINATED', 'CANCELLED']) {
      await wrapper.setProps({ contract: { ...contract, status } })
      expect(wrapper.find(selector).exists()).toBe(false)
    }
  })

  it('prefills dates, validates the interval, and saves an unchanged version exactly once', async () => {
    let resolveSave
    const submit = vi.fn(() => new Promise(resolve => { resolveSave = resolve }))
    const wrapper = mountDialog(submit)
    const [start, end] = wrapper.findAll('input[type=date]')
    const save = button(wrapper, '保存日期')
    expect([start.element.value, end.element.value]).toEqual([contract.startDate, contract.endDate])
    expect(save.element.disabled).toBe(true)
    await end.setValue('')
    expect(wrapper.text()).toContain('请选择结束日期')
    await end.setValue('2025-12-31')
    expect(wrapper.text()).toContain('结束日期不能早于开始日期')
    expect(save.element.disabled).toBe(true)
    await end.setValue(contract.startDate)
    await wrapper.get('input[type=textarea]').setValue('  合同日期校正  ')
    await save.trigger('click')
    await save.trigger('click')
    expect(submit.mock.calls).toEqual([[8, {
      startDate: contract.startDate, endDate: contract.startDate, version: 0, changeReason: '合同日期校正'
    }]])
    const updated = { ...contract, endDate: contract.startDate, version: 1 }
    resolveSave(updated)
    await flushPromises()
    expect(wrapper.emitted('saved')).toEqual([[updated]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('preserves inputs on server conflict and refreshes only on explicit action', async () => {
    const submit = vi.fn().mockRejectedValue({ response: { status: 409, data: { message: '合同版本已变化，请刷新后重试' } } })
    const wrapper = mountDialog(submit)
    const [start] = wrapper.findAll('input[type=date]')
    await start.setValue('2026-01-02')
    await button(wrapper, '保存日期').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('合同版本已变化，请刷新后重试')
    expect(start.element.value).toBe('2026-01-02')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('reload')).toBeUndefined()
    await button(wrapper, '关闭并刷新合同').trigger('click')
    expect(wrapper.emitted('reload')).toHaveLength(1)
    expect(submit).toHaveBeenCalledTimes(1)
  })
})
