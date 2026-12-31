<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">备货需求</h2>
          <p class="subtitle">加权销量预测 × z 值补货 · OTB 预算卡控 · 多节点审批 → 补货事件 → 采购域</p>
        </div>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 130px" allow-clear @change="load">
          <a-select-option v-for="s in statuses" :key="s" :value="s">{{ statusLabel(s) }}</a-select-option>
        </a-select>
        <a-input-search v-model:value="query.skuCode" placeholder="SKU" style="width: 150px" allow-clear @search="load" />
        <a-button v-permission="'planning:req:add'" type="primary" size="small" @click="createOpen = true">新建备货需求</a-button>
      </div>

      <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="reqId"
        :pagination="{ pageSize: 10, total, onChange: (p: number) => { query.pageNum = p; load() } }" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'reqNo'">
            <code class="kv">{{ record.reqNo }}</code>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'forecast'">
            预测 {{ record.forecastQty }} × z{{ record.zFactor }} → 补 <b>{{ record.suggestedQty }}</b>
          </template>
          <template v-else-if="column.key === 'otb'">
            <a-tag :color="record.otbPassed ? 'green' : 'red'">¥{{ record.otbBudget }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-if="record.status === 'DRAFT'" v-permission="'planning:req:submit'"
              type="link" size="small" @click="doSubmit(record)" :loading="record._submitting">提交审批</a-button>
            <span v-else-if="record.status === 'APPROVED'" class="ok-text">待采购下推</span>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新建 -->
    <a-modal v-model:open="createOpen" title="新建备货需求（z 值补货）" @ok="submitCreate" :confirm-loading="submitting" width="560px" destroy-on-close>
      <a-form layout="vertical">
        <a-row :gutter="12">
          <a-col :span="12">
            <a-form-item label="SKU" required><a-input v-model:value="form.skuCode" placeholder="SKU-A" /></a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="仓库" required>
              <a-select v-model:value="form.warehouseId">
                <a-select-option v-for="w in warehouses" :key="w" :value="w">{{ w }}</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="12">
          <a-col :span="8"><a-form-item label="近 7 天销量"><a-input-number v-model:value="form.sales7" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="近 14 天销量"><a-input-number v-model:value="form.sales14" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="近 30 天销量"><a-input-number v-model:value="form.sales30" :min="0" style="width:100%" /></a-form-item></a-col>
        </a-row>
        <a-row :gutter="12">
          <a-col :span="8"><a-form-item label="当前可用水位"><a-input-number v-model:value="form.currentAvailable" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="再订货点"><a-input-number v-model:value="form.reorderPoint" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="单位成本（元）" required><a-input-number v-model:value="form.unitCost" :min="0.01" style="width:100%" /></a-form-item></a-col>
        </a-row>
        <a-form-item label="z 值安全系数（默认 1.5）"><a-input-number v-model:value="form.zFactor" :min="0" :step="0.1" style="width: 160px" /></a-form-item>
        <a-alert type="info" show-icon
          :message="`建议量 = ceil(预测 × z) − 可用 + 再订货点（加权销量 7/14/30 天自动算）`" />
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { listReplenish, createReplenish, submitReplenish, type ReplenishView } from '@/api/domains'

const warehouses = ['wh-01', 'wh-02', 'wh-03']
const statuses = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CONVERTED']

const columns = [
  { title: '需求单号', key: 'reqNo', width: 140 },
  { title: 'SKU / 仓', key: 'sku', width: 150, customRender: ({ record }: any) => `${record.skuCode} @ ${record.warehouseId}` },
  { title: '预测 → 建议量', key: 'forecast' },
  { title: 'OTB 预算', key: 'otb', width: 100 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 110 }
]

const rows = ref<(ReplenishView & { _submitting?: boolean })[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ pageNum: 1, status: undefined as string | undefined, skuCode: '' })

async function load() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: 10 }
    if (query.status) params.status = query.status
    if (query.skuCode?.trim()) params.skuCode = query.skuCode.trim()
    const r = await listReplenish(params)
    rows.value = r.rows
    total.value = r.total
  } catch (e: any) {
    message.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const submitting = ref(false)
const createOpen = ref(false)
const form = reactive({ skuCode: '', warehouseId: 'wh-01', sales7: 0, sales14: 0, sales30: 0, currentAvailable: 0, reorderPoint: 0, unitCost: 1, zFactor: 1.5 })

async function submitCreate() {
  if (!form.skuCode.trim() || form.unitCost <= 0) {
    message.warning('请填写 SKU 与单位成本')
    return
  }
  submitting.value = true
  try {
    await createReplenish({
      skuCode: form.skuCode.trim(),
      warehouseId: form.warehouseId,
      salesByWindow: { '7': form.sales7, '14': form.sales14, '30': form.sales30 },
      currentAvailable: form.currentAvailable,
      reorderPoint: form.reorderPoint,
      unitCost: form.unitCost,
      zFactor: form.zFactor
    })
    message.success('备货需求已创建（DRAFT）')
    createOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '创建失败') } finally { submitting.value = false }
}

async function doSubmit(record: any) {
  record._submitting = true
  try {
    await submitReplenish(record.reqId)
    message.success('已提交（OTB 卡控 + 计划主管审批）')
    await load()
  } catch (e: any) { message.error(e?.message || '提交失败') } finally { record._submitting = false }
}

function statusLabel(s: string) {
  const m: Record<string, string> = { DRAFT: '草稿', SUBMITTED: '审批中', APPROVED: '已批准', REJECTED: '已驳回', CONVERTED: '已下推 PO' }
  return m[s] || s
}
function statusColor(s: string) {
  const m: Record<string, string> = { DRAFT: 'default', SUBMITTED: 'processing', APPROVED: 'success', REJECTED: 'error', CONVERTED: 'cyan' }
  return m[s] || 'default'
}

onMounted(load)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.ok-text { color: #999; font-size: 12px; }
</style>
