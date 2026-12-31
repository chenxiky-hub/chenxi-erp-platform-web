<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">出库单管理</h2>
          <p class="subtitle">订单已支付 → 占用库存 → 拣货 → 标发（trackingNo）→ 已出库事件 → 物流域</p>
        </div>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 130px" allow-clear @change="load">
          <a-select-option v-for="s in statuses" :key="s" :value="s">{{ statusLabel(s) }}</a-select-option>
        </a-select>
        <a-input-search v-model:value="query.keyword" placeholder="出库单号 / scOrderNo / trackingNo" style="width: 240px" allow-clear @search="load" />
        <a-button v-permission="'fulfillment:outbound:add'" type="primary" size="small" @click="createOpen = true">从订单建出库单</a-button>
      </div>

      <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="outboundId"
        :pagination="{ pageSize: 10, total, onChange: (p: number) => { query.pageNum = p; load() } }" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'outboundNo'">
            <code class="kv">{{ record.outboundNo }}</code>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'tracking'">
            <code v-if="record.trackingNo" class="kv">{{ record.trackingNo }}</code>
            <span v-else class="muted">—</span>
          </template>
          <template v-else-if="column.key === 'remark'">
            <span class="muted small">{{ record.remark || '' }}</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small" wrap>
              <a-button v-if="record.status === 'ALLOCATED'" v-permission="'fulfillment:outbound:edit'"
                type="link" size="small" @click="doAction(record, 'start-picking', '开始拣货')">开始拣货</a-button>
              <a-button v-if="record.status === 'PICKING'" v-permission="'fulfillment:outbound:edit'"
                type="link" size="small" @click="openPick(record)">拣货回填</a-button>
              <a-button v-if="record.status === 'PICKING'" v-permission="'fulfillment:outbound:edit'"
                type="link" size="small" @click="doAction(record, 'complete-picking', '拣货完成')">完成拣货</a-button>
              <a-button v-if="record.status === 'PICKED'" v-permission="'fulfillment:outbound:edit'"
                type="link" size="small" @click="openShip(record)">标发</a-button>
              <a-popconfirm v-if="['ALLOCATED','PICKING','PICKED'].includes(record.status)" title="取消并释放占用？" @confirm="doCancel(record)">
                <a-button v-permission="'fulfillment:outbound:edit'" type="link" size="small" danger>取消</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
        <template #expandedRowRender="{ record }">
          <div class="lines">
            <div v-for="l in record.lines" :key="l.lineId" class="line-row">
              <code class="kv">{{ l.skuCode }}</code> 应拣 {{ l.qty }}
              <span v-if="l.pickedQty > 0" class="picked">· 实拣 {{ l.pickedQty }}</span>
            </div>
          </div>
        </template>
      </a-table>
    </a-card>

    <!-- 从订单建出库单 -->
    <a-modal v-model:open="createOpen" title="从已支付订单建出库单" @ok="submitCreate" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="订单 ID" required><a-input v-model:value="createForm.orderId" placeholder="ord-xxx" /></a-form-item>
        <a-form-item label="scOrderNo" required><a-input v-model:value="createForm.scOrderNo" placeholder="SCxxxx" /></a-form-item>
        <a-row :gutter="12">
          <a-col :span="12"><a-form-item label="平台"><a-select v-model:value="createForm.platform">
            <a-select-option value="EBAY">EBAY</a-select-option><a-select-option value="AMAZON">AMAZON</a-select-option>
            <a-select-option value="TEMU">TEMU</a-select-option>
          </a-select></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="履约仓">
            <a-select v-model:value="createForm.warehouseId">
              <a-select-option v-for="w in warehouses" :key="w" :value="w">{{ w }}</a-select-option>
            </a-select></a-form-item></a-col>
        </a-row>
        <a-form-item label="行项（SKU:数量，逗号分隔）" required>
          <a-input v-model:value="createForm.linesText" placeholder="SKU-A:10, SKU-B:5" />
        </a-form-item>
        <a-alert type="info" show-icon message="将逐行占用库存；任一行不足整单留 CREATED 并自动回滚" />
      </a-form>
    </a-modal>

    <!-- 拣货回填 -->
    <a-modal v-model:open="pickOpen" title="拣货回填（实拣数量 → 库存出库）" @ok="submitPick" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical" v-if="pickRecord">
        <div v-for="l in pickRecord.lines" :key="l.lineId" class="pick-row">
          <code class="kv">{{ l.skuCode }}</code> 应拣 {{ l.qty }}
          <a-input-number v-if="l.pickedQty === 0" v-model:value="pickQtys[l.lineId]" :min="1" :max="l.qty" size="small" />
          <span v-else class="picked">已拣 {{ l.pickedQty }}</span>
        </div>
      </a-form>
    </a-modal>

    <!-- 标发 -->
    <a-modal v-model:open="shipOpen" title="标发出库（trackingNo 必填）" @ok="submitShip" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="物流单号 trackingNo" required>
          <a-input v-model:value="shipForm.trackingNo" placeholder="如 TRK-2026-0001（与物流域衔接键）" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { listOutbounds, createOutbound, pickLine, shipOutbound, type OutboundView } from '@/api/domains'
import request from '@/api/request'

const warehouses = ['wh-01', 'wh-02', 'wh-03']
const statuses = ['CREATED', 'ALLOCATED', 'PICKING', 'PICKED', 'SHIPPED', 'CANCELLED']

const columns = [
  { title: '出库单号', key: 'outboundNo', width: 140 },
  { title: 'scOrderNo', dataIndex: 'scOrderNo', width: 140 },
  { title: '仓库', dataIndex: 'warehouseId', width: 80 },
  { title: 'trackingNo', key: 'tracking', width: 130 },
  { title: '状态', key: 'status', width: 95 },
  { title: '备注', key: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 230 }
]

const rows = ref<OutboundView[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ pageNum: 1, status: undefined as string | undefined, keyword: '' })

async function load() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: 10 }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const r = await listOutbounds(params)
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
const createForm = reactive({ orderId: '', scOrderNo: '', shopId: 'shop-01', platform: 'EBAY', warehouseId: 'wh-01', linesText: '' })

async function submitCreate() {
  if (!createForm.orderId.trim() || !createForm.scOrderNo.trim() || !createForm.linesText.trim()) {
    message.warning('请填写订单与行项')
    return
  }
  const lines = createForm.linesText.split(/[,，]/).map(s => s.trim()).filter(Boolean).map(s => {
    const [sku, qty] = s.split(/[:：]/)
    return { skuCode: sku.trim(), qty: parseInt(qty || '1', 10) }
  })
  submitting.value = true
  try {
    await createOutbound({ ...createForm, orderId: createForm.orderId.trim(), scOrderNo: createForm.scOrderNo.trim(), lines })
    message.success('出库单已创建（已占用库存）')
    createOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '创建失败') } finally { submitting.value = false }
}

async function doAction(record: OutboundView, action: string, tip: string) {
  try {
    await request.post(`/fulfillment/outbound/${record.outboundId}/${action}`)
    message.success(tip + '成功')
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

const pickOpen = ref(false)
const pickRecord = ref<OutboundView | null>(null)
const pickQtys = reactive<Record<string, number>>({})

function openPick(record: OutboundView) {
  pickRecord.value = record
  Object.keys(pickQtys).forEach(k => delete pickQtys[k])
  record.lines.forEach(l => { if (l.pickedQty === 0) pickQtys[l.lineId] = l.qty })
  pickOpen.value = true
}

async function submitPick() {
  if (!pickRecord.value) return
  const record = pickRecord.value
  submitting.value = true
  try {
    for (const l of record.lines) {
      if (l.pickedQty === 0 && pickQtys[l.lineId] > 0) {
        await pickLine(record.outboundId, l.lineId, pickQtys[l.lineId])
      }
    }
    message.success('拣货回填完成（库存已出库）')
    pickOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '回填失败') } finally { submitting.value = false }
}

const shipOpen = ref(false)
const shipForm = reactive({ trackingNo: '', record: null as OutboundView | null })

function openShip(record: OutboundView) {
  shipForm.trackingNo = ''
  shipForm.record = record
  shipOpen.value = true
}

async function submitShip() {
  if (!shipForm.trackingNo.trim() || !shipForm.record) {
    message.warning('trackingNo 必填（物流域衔接键）')
    return
  }
  submitting.value = true
  try {
    await shipOutbound(shipForm.record.outboundId, shipForm.trackingNo.trim())
    message.success('已标发（发已出库事件 → 物流域）')
    shipOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '标发失败') } finally { submitting.value = false }
}

async function doCancel(record: OutboundView) {
  try {
    await request.post(`/fulfillment/outbound/${record.outboundId}/cancel`, { reason: '页面取消' })
    message.success('已取消（释放占用）')
    await load()
  } catch (e: any) { message.error(e?.message || '取消失败') }
}

function statusLabel(s: string) {
  const m: Record<string, string> = { CREATED: '已建单', ALLOCATED: '已占用', PICKING: '拣货中', PICKED: '已拣完', SHIPPED: '已出库', CANCELLED: '已取消' }
  return m[s] || s
}
function statusColor(s: string) {
  const m: Record<string, string> = { CREATED: 'default', ALLOCATED: 'blue', PICKING: 'processing', PICKED: 'cyan', SHIPPED: 'green', CANCELLED: 'error' }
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
.muted { color: #bbb; }
.small { font-size: 12px; }
.picked { color: #237804; }
.lines { padding: 4px 0; }
.line-row { padding: 2px 0; font-size: 12px; }
.pick-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; }
</style>
