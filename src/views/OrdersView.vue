<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">订单管理</h2>
          <p class="subtitle">scOrderNo 统一订单主表 · 多平台接入 · 清洗（脏单/修复） · 状态机</p>
        </div>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 120px" allow-clear @change="load">
          <a-select-option v-for="s in statuses" :key="s" :value="s">{{ statusLabel(s) }}</a-select-option>
        </a-select>
        <a-select v-model:value="query.cleanStatus" placeholder="清洗状态" style="width: 110px" allow-clear @change="load">
          <a-select-option value="CLEAN">CLEAN</a-select-option>
          <a-select-option value="DIRTY">DIRTY</a-select-option>
          <a-select-option value="FIXED">FIXED</a-select-option>
        </a-select>
        <a-input-search v-model:value="query.keyword" placeholder="scOrderNo / 平台单号 / 买家" style="width: 230px" allow-clear @search="load" />
      </div>

      <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="orderId"
        :pagination="{ pageSize: 10, total, onChange: (p: number) => { query.pageNum = p; load() } }" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'scOrderNo'">
            <code class="kv">{{ record.scOrderNo }}</code>
          </template>
          <template v-else-if="column.key === 'platform'">
            <a-tag :color="platformColor(record.platform)">{{ record.platform }}</a-tag>
          </template>
          <template v-else-if="column.key === 'clean'">
            <a-tag v-if="record.cleanStatus === 'DIRTY'" color="red" :title="record.dirtyReason">脏单</a-tag>
            <a-tag v-else-if="record.cleanStatus === 'FIXED'" color="orange">已修复</a-tag>
            <a-tag v-else color="green">干净</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 'PAID' ? 'green' : record.status === 'CANCELLED' ? 'default' : 'blue'">
              {{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small">
              <a-button v-if="record.cleanStatus === 'DIRTY'" v-permission="'order:order:edit'"
                type="link" size="small" @click="doFix(record)">修复</a-button>
              <a-button v-if="record.status === 'CREATED' && record.cleanStatus !== 'DIRTY'" v-permission="'order:order:edit'"
                type="link" size="small" @click="doPay(record)">支付确认</a-button>
              <a-popconfirm v-if="record.status !== 'CANCELLED'" title="取消该订单？" @confirm="doCancel(record)">
                <a-button v-permission="'order:order:edit'" type="link" size="small" danger>取消</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
        <template #expandedRowRender="{ record }">
          <div class="lines">
            <div v-for="(l, i) in record.lines" :key="i" class="line-row">
              <code class="kv">{{ l.skuCode }}</code> × {{ l.qty }} @ {{ l.unitPrice }} = {{ l.lineAmount }}
            </div>
            <div v-if="record.dirtyReason" class="dirty">⚠ 脏单原因：{{ record.dirtyReason }}</div>
          </div>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { listOrders, payOrder, fixOrder, cancelOrder, type OrderView } from '@/api/domains'

const statuses = ['CREATED', 'PAID', 'CANCELLED']

const columns = [
  { title: 'scOrderNo', key: 'scOrderNo', width: 150 },
  { title: '平台单号', dataIndex: 'platformOrderNo', width: 130 },
  { title: '平台', key: 'platform', width: 85 },
  { title: '买家', dataIndex: 'buyerName', width: 100, ellipsis: true },
  { title: '金额', key: 'amount', width: 100, customRender: ({ record }: any) => `${record.totalAmount} ${record.currency}` },
  { title: '清洗', key: 'clean', width: 80 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 200 }
]

const rows = ref<OrderView[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ pageNum: 1, status: undefined as string | undefined, cleanStatus: undefined as string | undefined, keyword: '' })

async function load() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: 10 }
    if (query.status) params.status = query.status
    if (query.cleanStatus) params.cleanStatus = query.cleanStatus
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const r = await listOrders(params)
    rows.value = r.rows
    total.value = r.total
  } catch (e: any) {
    message.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function doPay(record: OrderView) {
  try {
    await payOrder(record.orderId)
    message.success('已确认支付（发订单已支付事件 → 履约域）')
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doFix(record: OrderView) {
  try {
    await fixOrder(record.orderId)
    message.success('脏单已修复（FIXED）')
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doCancel(record: OrderView) {
  try {
    await cancelOrder(record.orderId, '页面手动取消')
    message.success('订单已取消')
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

function statusLabel(s: string) {
  const m: Record<string, string> = { CREATED: '已创建', PAID: '已支付', CANCELLED: '已取消' }
  return m[s] || s
}
function platformColor(p: string) {
  const map: Record<string, string> = { EBAY: 'red', AMAZON: 'orange', TEMU: 'geekblue', VC: 'green' }
  return map[p] || 'default'
}

onMounted(load)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.lines { padding: 4px 0; }
.line-row { padding: 2px 0; font-size: 12px; }
.dirty { color: #cf1322; margin-top: 6px; font-size: 12px; }
</style>
