<template>
  <div class="pr-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">请购单（跟单工作台）</h2>
          <p class="subtitle">需求审批通过生成 · 跟单核对价格/供应商 → 确认 → 下推拆 PO</p>
        </div>
        <a-space wrap>
          <a-button @click="loadPrs" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
        </a-space>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 150px" allow-clear @change="onSearch">
          <a-select-option value="DRAFT">待跟单确认</a-select-option>
          <a-select-option value="CONFIRMED">已确认（可下推）</a-select-option>
          <a-select-option value="CONVERTED">已下推</a-select-option>
          <a-select-option value="CANCELLED">已取消</a-select-option>
        </a-select>
        <a-input-search
          v-model:value="query.keyword"
          placeholder="搜索 PR 单号 / 备注"
          style="width: 240px"
          allow-clear
          @search="onSearch"
        />
        <span class="total-hint">共 {{ total }} 单</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="prs"
        :loading="loading"
        row-key="prId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadPrs() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'prNo'">
            <a class="pr-no" @click="openDetail(record)">{{ record.prNo }}</a>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'totalAmount'">
            <span class="amount">{{ record.totalAmount }}</span>
          </template>
          <template v-else-if="column.key === 'unpricedCount'">
            <a-tag v-if="record.unpricedCount > 0" color="orange">{{ record.unpricedCount }} 行未补价</a-tag>
            <a-tag v-else color="green">已齐</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openDetail(record)">跟单</a-button>
              <a-button v-if="record.status === 'DRAFT' && record.unpricedCount === 0" v-permission="'procurement:po:edit'" type="link" size="small" @click="doConfirm(record)">确认</a-button>
              <a-button v-if="record.status === 'CONFIRMED'" v-permission="'procurement:po:issue'" type="link" size="small" @click="openIssue(record)">下推</a-button>
              <a-popconfirm v-if="record.status === 'DRAFT' || record.status === 'CONFIRMED'" title="确认取消该请购单？" @confirm="doCancel(record)">
                <a-button v-permission="'procurement:po:edit'" type="link" size="small" danger>取消</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- PR 跟单详情抽屉（补价工作台） -->
    <a-drawer v-model:open="detailOpen" :title="detailPr?.prNo || '请购单'" width="720" destroy-on-close>
      <template v-if="detailPr">
        <a-descriptions title="基本信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="状态">
            <a-tag :color="statusColor(detailPr.status)">{{ statusLabel(detailPr.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="来源需求">{{ detailPr.requisitionId || '—' }}</a-descriptions-item>
          <a-descriptions-item label="总金额">{{ detailPr.totalAmount }}</a-descriptions-item>
          <a-descriptions-item label="跟单人">{{ detailPr.createdBy || '—' }}</a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ detailPr.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">
            行项（{{ detailPr.lines.length }}）
            <a-tag v-if="detailPr.status === 'DRAFT'" color="blue" style="margin-left: 8px">
              跟单中：补价格 / 核供应商
            </a-tag>
          </h4>
          <a-table :columns="lineColumns" :data-source="detailPr.lines" :pagination="false" size="small" row-key="lineId">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'unitPrice'">
                <a-input-number v-if="detailPr.status === 'DRAFT'"
                  :value="Number(record.unitPrice) || undefined"
                  @change="(v: any) => updateLinePrice(record.lineId, v)"
                  :min="0.01" size="small" style="width: 110px" placeholder="单价" />
                <span v-else>{{ record.unitPrice }}</span>
              </template>
              <template v-else-if="column.key === 'supplierId'">
                <a-input v-if="detailPr.status === 'DRAFT'"
                  :value="record.supplierId"
                  @change="(e: any) => updateLineSupplier(record.lineId, e.target.value)"
                  size="small" style="width: 150px" />
                <span v-else>{{ record.supplierId }}</span>
              </template>
              <template v-else-if="column.key === 'amount'">
                {{ computedAmount(record) }}
              </template>
            </template>
          </a-table>
        </div>

        <div class="detail-actions">
          <a-space wrap>
            <a-button v-if="detailPr.status === 'DRAFT'" v-permission="'procurement:po:edit'" type="primary"
              @click="savePrices" :loading="submitting">保存补价</a-button>
            <a-button v-if="detailPr.status === 'DRAFT' && detailPr.unpricedCount === 0"
              v-permission="'procurement:po:edit'" @click="doConfirm(detailPr)">跟单确认</a-button>
            <a-button v-if="detailPr.status === 'CONFIRMED'" v-permission="'procurement:po:issue'"
              type="primary" @click="openIssue(detailPr)">下推（拆 PO）</a-button>
          </a-space>
        </div>
      </template>
    </a-drawer>

    <!-- 下推结果 -->
    <a-modal v-model:open="issueResultOpen" title="下推成功" :footer="null" width="560px">
      <a-result status="success" :title="`已创建 ${issueResult.length} 张采购单（已进入审批）`">
        <template #extra>
          <div class="result-list">
            <div v-for="po in issueResult" :key="po.poId" class="result-item">
              <code>{{ po.poNo }}</code>
              <span class="muted">供应商 {{ po.supplierId }} · {{ po.lineCount }} 行 · 待审批</span>
            </div>
          </div>
          <a-button type="primary" @click="gotoPo">去 PO 审批</a-button>
        </template>
      </a-result>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { ReloadOutlined } from '@ant-design/icons-vue'
import { listPr, getPr, pricePrBatch, confirmPr, cancelPr, issuePr } from '@/api/procurement'
import type { PrView } from '@/api/procurement'

const router = useRouter()

const columns = [
  { title: 'PR 单号', key: 'prNo', width: 170 },
  { title: '状态', key: 'status', width: 140 },
  { title: '行项', dataIndex: 'lineCount', width: 70 },
  { title: '金额', key: 'totalAmount', width: 110 },
  { title: '补价进度', key: 'unpricedCount', width: 110 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 220 }
]

const lineColumns = [
  { title: 'SKU', dataIndex: 'sku', width: 130 },
  { title: '数量', dataIndex: 'qty', width: 80 },
  { title: '单价', key: 'unitPrice', width: 130 },
  { title: '供应商', key: 'supplierId', width: 170 },
  { title: '金额', key: 'amount', width: 110 },
  { title: '备注', dataIndex: 'remark', ellipsis: true }
]

const prs = ref<PrView[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)

const query = reactive({
  pageNum: 1, pageSize: 20,
  status: undefined as string | undefined, keyword: ''
})

async function loadPrs() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: query.pageSize }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const result = await listPr(params)
    prs.value = result.rows
    total.value = result.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadPrs()
}

// ===== 跟单详情（补价工作台） =====
const detailOpen = ref(false)
const detailPr = ref<PrView | null>(null)
const priceEdits = reactive<Record<string, { unitPrice?: number; supplierId?: string }>>({})

async function openDetail(record: PrView) {
  try {
    detailPr.value = await getPr(record.prId)
    Object.keys(priceEdits).forEach(k => delete priceEdits[k])
    detailOpen.value = true
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载详情失败')
  }
}

function updateLinePrice(lineId: string, v: number | null) {
  priceEdits[lineId] = { ...priceEdits[lineId], unitPrice: v || undefined }
}

function updateLineSupplier(lineId: string, v: string) {
  priceEdits[lineId] = { ...priceEdits[lineId], supplierId: v }
}

function computedAmount(record: any) {
  const price = priceEdits[record.lineId]?.unitPrice ?? Number(record.unitPrice)
  const qty = Number(record.qty)
  return price > 0 ? (price * qty).toFixed(2) : '—'
}

async function savePrices() {
  if (!detailPr.value) return
  const updates = Object.entries(priceEdits)
    .filter(([, v]) => v.unitPrice !== undefined || v.supplierId !== undefined)
    .map(([lineId, v]) => ({
      lineId,
      unitPrice: v.unitPrice ?? Number(detailPr.value!.lines.find(l => l.lineId === lineId)?.unitPrice || 0),
      supplierId: v.supplierId
    }))
  if (updates.length === 0) {
    message.info('没有修改')
    return
  }
  submitting.value = true
  try {
    const unpriced = updates.filter(u => !u.unitPrice || u.unitPrice <= 0)
    if (unpriced.length > 0) {
      message.warning(`有 ${unpriced.length} 行价格无效（必须大于 0）`)
      return
    }
    detailPr.value = await pricePrBatch(detailPr.value.prId, updates)
    Object.keys(priceEdits).forEach(k => delete priceEdits[k])
    message.success('补价已保存')
    await loadPrs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

// ===== 确认/取消 =====
async function doConfirm(pr: PrView) {
  try {
    await confirmPr(pr.prId)
    message.success('跟单确认完成，可下推')
    await loadPrs()
    if (detailOpen.value && detailPr.value) detailPr.value = await getPr(pr.prId)
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '操作失败')
  }
}

async function doCancel(pr: PrView) {
  try {
    await cancelPr(pr.prId)
    message.success('已取消')
    await loadPrs()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

// ===== 下推 =====
const issueResultOpen = ref(false)
const issueResult = ref<{ poId: string; poNo: string; supplierId: string; lineCount: number }[]>([])

async function openIssue(pr: PrView) {
  submitting.value = true
  try {
    const result = await issuePr(pr.prId)
    issueResult.value = result.pos
    issueResultOpen.value = true
    detailOpen.value = false
    await loadPrs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '下推失败')
  } finally {
    submitting.value = false
  }
}

function gotoPo() {
  issueResultOpen.value = false
  router.push('/po')
}

// ===== 展示辅助 =====
function statusLabel(s: string) {
  const map: Record<string, string> = {
    DRAFT: '待跟单确认', CONFIRMED: '已确认', CONVERTED: '已下推', CANCELLED: '已取消'
  }
  return map[s] || s
}

function statusColor(s: string) {
  const map: Record<string, string> = {
    DRAFT: 'default', CONFIRMED: 'processing', CONVERTED: 'success', CANCELLED: 'red'
  }
  return map[s] || 'default'
}

onMounted(loadPrs)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.pr-no { font-family: monospace; font-weight: 500; }
.amount { font-family: monospace; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 8px; font-size: 14px; font-weight: 600; display: flex; align-items: center; }
.detail-actions { margin-top: 8px; padding-top: 12px; border-top: 1px solid #f0f0f0; }
.result-list { text-align: left; margin-bottom: 16px; }
.result-item { padding: 4px 0; display: flex; gap: 12px; align-items: center; }
.muted { color: #999; font-size: 12px; }
</style>
