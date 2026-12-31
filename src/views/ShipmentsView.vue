<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">运单管理</h2>
          <p class="subtitle">已出库 → 面单 → 上网 → 运输 → 清关 → 签收 · 轨迹 append-only · 运费三段</p>
        </div>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 130px" allow-clear @change="load">
          <a-select-option v-for="s in statuses" :key="s" :value="s">{{ statusLabel(s) }}</a-select-option>
        </a-select>
        <a-input-search v-model:value="query.keyword" placeholder="运单号 / trackingNo / 出库单号" style="width: 230px" allow-clear @search="load" />
      </div>

      <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="shipmentId"
        :pagination="{ pageSize: 10, total, onChange: (p: number) => { query.pageNum = p; load() } }" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'shipmentNo'">
            <code class="kv">{{ record.shipmentNo }}</code>
          </template>
          <template v-else-if="column.key === 'trackingNo'">
            <code class="kv">{{ record.trackingNo }}</code>
          </template>
          <template v-else-if="column.key === 'carrier'">
            <a-tag color="purple">{{ record.carrierCode }}</a-tag> {{ record.shipMode }}
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
            <div v-if="record.exceptionCode" class="exc">{{ record.exceptionDesc }}</div>
          </template>
          <template v-else-if="column.key === 'fees'">
            <span v-if="record.fees?.actual != null" class="fee">实际 {{ record.fees.actual }}</span>
            <span v-if="record.fees?.reconciled != null" class="fee fee-rec">对账 {{ record.fees.reconciled }}</span>
            <span v-if="record.fees?.diff != null && record.fees.diff !== 0" class="fee fee-diff">差 {{ record.fees.diff }}</span>
          </template>
          <template v-else-if="column.key === 'track'">
            <span class="muted small">{{ record.lastTrackDesc || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small" wrap>
              <a-button v-if="record.status === 'CREATED'" v-permission="'logistics:shipment:edit'"
                type="link" size="small" @click="openLabel(record)">出面单</a-button>
              <a-button v-if="record.status === 'LABELED' || record.status === 'IN_TRANSIT'" v-permission="'logistics:shipment:edit'"
                type="link" size="small" @click="openTrack(record)">轨迹上报</a-button>
              <a-button type="link" size="small" @click="openTimeline(record)">时间线</a-button>
              <a-button v-if="record.status === 'LABELED' || record.status === 'IN_TRANSIT'" v-permission="'logistics:shipment:edit'"
                type="link" size="small" @click="openFee(record)">实际运费</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 出面单 -->
    <a-modal v-model:open="labelOpen" title="出面单" @ok="submitLabel" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="面单地址（labelUrl）" required>
          <a-input v-model:value="labelForm.labelUrl" placeholder="https://carrier.com/label.pdf" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 轨迹上报 -->
    <a-modal v-model:open="trackOpen" title="承运商轨迹上报" @ok="submitTrack" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="节点状态" required>
          <a-select v-model:value="trackForm.nodeStatus">
            <a-select-option value="PICKED_UP">已揽收</a-select-option>
            <a-select-option value="IN_TRANSIT">运输中</a-select-option>
            <a-select-option value="CUSTOMS">清关中</a-select-option>
            <a-select-option value="OUT_FOR_DELIVERY">派送中</a-select-option>
            <a-select-option value="DELIVERED">已签收</a-select-option>
            <a-select-option value="EXCEPTION">异常（破损/停滞）</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="节点描述"><a-input v-model:value="trackForm.nodeDesc" placeholder="如：包裹破损" /></a-form-item>
        <a-form-item label="位置"><a-input v-model:value="trackForm.location" placeholder="如：Los Angeles" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 实际运费 -->
    <a-modal v-model:open="feeOpen" title="录入实际运费（ACTUAL 段）" @ok="submitFee" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="实际运费（USD）" required>
          <a-input-number v-model:value="feeForm.amount" :min="0" :step="0.1" style="width: 100%" />
        </a-form-item>
        <a-alert type="info" show-icon message="录实际运费后可在财务域对账（差异自动计算）" />
      </a-form>
    </a-modal>

    <!-- 轨迹时间线 -->
    <a-modal v-model:open="timelineOpen" title="轨迹时间线（append-only）" :footer="null" width="560px">
      <a-timeline v-if="timeline.length" style="margin-top: 12px">
        <a-timeline-item v-for="(t, i) in timeline" :key="i"
          :color="t.nodeStatus === 'EXCEPTION' ? 'red' : t.nodeStatus === 'DELIVERED' ? 'green' : 'blue'">
          <b>{{ nodeLabel(t.nodeStatus) }}</b> {{ t.nodeDesc || '' }}
          <div class="muted small">{{ t.location || '' }} · {{ (t.occurredAt || '').replace('T', ' ').slice(0, 19) }}</div>
        </a-timeline-item>
      </a-timeline>
      <a-empty v-else description="暂无轨迹" />
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { listShipments, labelShipment, trackShipment, timelineShipment, actualFeeShipment, type ShipmentView } from '@/api/domains'

const statuses = ['CREATED', 'LABELED', 'IN_TRANSIT', 'DELIVERED', 'EXCEPTION']

const columns = [
  { title: '运单号', key: 'shipmentNo', width: 135 },
  { title: 'trackingNo', key: 'trackingNo', width: 125 },
  { title: '承运商', key: 'carrier', width: 120 },
  { title: '状态', key: 'status', width: 100 },
  { title: '最新轨迹', key: 'track', ellipsis: true },
  { title: '运费', key: 'fees', width: 150 },
  { title: '操作', key: 'action', width: 230 }
]

const rows = ref<ShipmentView[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ pageNum: 1, status: undefined as string | undefined, keyword: '' })

async function load() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: 10 }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const r = await listShipments(params)
    rows.value = r.rows
    total.value = r.total
  } catch (e: any) {
    message.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const submitting = ref(false)
const labelOpen = ref(false)
const labelForm = reactive({ labelUrl: '', record: null as ShipmentView | null })

function openLabel(record: ShipmentView) {
  labelForm.labelUrl = `https://label.${record.carrierCode.toLowerCase()}.com/${record.trackingNo}.pdf`
  labelForm.record = record
  labelOpen.value = true
}

async function submitLabel() {
  if (!labelForm.labelUrl.trim() || !labelForm.record) { message.warning('labelUrl 必填'); return }
  submitting.value = true
  try {
    await labelShipment(labelForm.record.shipmentId, labelForm.labelUrl.trim())
    message.success('面单已出（LABELED）')
    labelOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') } finally { submitting.value = false }
}

const trackOpen = ref(false)
const trackForm = reactive({ nodeStatus: 'IN_TRANSIT', nodeDesc: '', location: '', record: null as ShipmentView | null })

function openTrack(record: ShipmentView) {
  trackForm.nodeStatus = 'IN_TRANSIT'
  trackForm.nodeDesc = ''
  trackForm.location = ''
  trackForm.record = record
  trackOpen.value = true
}

async function submitTrack() {
  if (!trackForm.record) return
  submitting.value = true
  try {
    await trackShipment(trackForm.record.trackingNo, trackForm.nodeStatus, trackForm.nodeDesc, trackForm.location)
    message.success('轨迹已上报')
    trackOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '上报失败') } finally { submitting.value = false }
}

const feeOpen = ref(false)
const feeForm = reactive({ amount: 0, record: null as ShipmentView | null })

function openFee(record: ShipmentView) {
  feeForm.amount = record.fees?.actual || 10
  feeForm.record = record
  feeOpen.value = true
}

async function submitFee() {
  if (!feeForm.record || feeForm.amount <= 0) { message.warning('金额必须为正'); return }
  submitting.value = true
  try {
    await actualFeeShipment(feeForm.record.shipmentId, feeForm.amount)
    message.success('实际运费已录入')
    feeOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') } finally { submitting.value = false }
}

const timelineOpen = ref(false)
const timeline = ref<any[]>([])

async function openTimeline(record: ShipmentView) {
  try {
    timeline.value = await timelineShipment(record.trackingNo)
    timelineOpen.value = true
  } catch (e: any) { message.error(e?.message || '加载时间线失败') }
}

function statusLabel(s: string) {
  const m: Record<string, string> = { CREATED: '已接单', LABELED: '已出面单', IN_TRANSIT: '运输中', DELIVERED: '已签收', EXCEPTION: '异常' }
  return m[s] || s
}
function statusColor(s: string) {
  const m: Record<string, string> = { CREATED: 'default', LABELED: 'blue', IN_TRANSIT: 'processing', DELIVERED: 'green', EXCEPTION: 'red' }
  return m[s] || 'default'
}
function nodeLabel(n: string) {
  const m: Record<string, string> = { PICKED_UP: '揽收', IN_TRANSIT: '运输', CUSTOMS: '清关', OUT_FOR_DELIVERY: '派送', DELIVERED: '签收', EXCEPTION: '异常' }
  return m[n] || n
}

onMounted(load)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.muted { color: #999; }
.small { font-size: 12px; }
.exc { color: #cf1322; font-size: 12px; margin-top: 2px; }
.fee { display: inline-block; margin-right: 6px; font-size: 12px; }
.fee-rec { color: #0958d9; }
.fee-diff { color: #cf1322; }
</style>
