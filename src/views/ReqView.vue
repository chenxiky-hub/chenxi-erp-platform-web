<template>
  <div class="req-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">备货需求</h2>
          <p class="subtitle">电商采购源头 · 销量/水位驱动的补货计划 → 按供应商拆单转 PO</p>
        </div>
        <a-space wrap>
          <a-button @click="loadReqs" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'procurement:po:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>新建需求
          </a-button>
        </a-space>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 130px" allow-clear @change="onSearch">
          <a-select-option value="DRAFT">草稿</a-select-option>
          <a-select-option value="CONFIRMED">已确认（可转单）</a-select-option>
          <a-select-option value="CONVERTED">已转出</a-select-option>
          <a-select-option value="CANCELLED">已取消</a-select-option>
        </a-select>
        <a-input-search
          v-model:value="query.keyword"
          placeholder="搜索需求单号 / 备注"
          style="width: 240px"
          allow-clear
          @search="onSearch"
        />
        <span class="total-hint">共 {{ total }} 单</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="reqs"
        :loading="loading"
        row-key="requisitionId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadReqs() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'reqNo'">
            <a class="req-no" @click="openDetail(record)">{{ record.reqNo }}</a>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'source'">
            <a-tag :color="record.source === 'PLAN' ? 'purple' : 'default'">
              {{ record.source === 'PLAN' ? '计划域' : '人工' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
              <a-button v-if="record.status === 'DRAFT'" v-permission="'procurement:po:edit'" type="link" size="small" @click="doConfirm(record)">确认</a-button>
              <a-button v-if="record.status === 'CONFIRMED'" v-permission="'procurement:po:add'" type="link" size="small" @click="openConvert(record)">转采购单</a-button>
              <a-popconfirm v-if="record.status === 'DRAFT' || record.status === 'CONFIRMED'" title="确认取消该需求？" @confirm="doCancel(record)">
                <a-button v-permission="'procurement:po:edit'" type="link" size="small" danger>取消</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 需求详情抽屉 -->
    <a-drawer v-model:open="detailOpen" :title="detailReq?.reqNo || '需求详情'" width="600" destroy-on-close>
      <template v-if="detailReq">
        <a-descriptions title="基本信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="状态">
            <a-tag :color="statusColor(detailReq.status)">{{ statusLabel(detailReq.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="来源">{{ detailReq.source === 'PLAN' ? '计划域' : '人工' }}</a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ detailReq.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">行项（{{ detailReq.lines.length }}）——按建议供应商拆单</h4>
          <a-table :columns="lineColumns" :data-source="detailReq.lines" :pagination="false" size="small" row-key="lineId">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'pending'">
                <a-tag :color="Number(record.pending) > 0 ? 'orange' : 'green'">
                  {{ record.pending > 0 ? `待转 ${record.pending}` : '已转完' }}
                </a-tag>
              </template>
            </template>
          </a-table>
        </div>
      </template>
    </a-drawer>

    <!-- 新建需求 -->
    <a-modal v-model:open="createOpen" title="新建备货需求" @ok="submitCreate" :confirm-loading="submitting" width="680px" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="备注"><a-input v-model:value="createForm.remark" placeholder="如：双旦大促备货" /></a-form-item>
        <a-form-item label="行项（每行必填建议供应商——转单时按供应商拆分）" required>
          <div v-for="(line, i) in createForm.lines" :key="i" class="line-row">
            <a-input v-model:value="line.sku" placeholder="SKU" style="width: 150px" />
            <a-input-number v-model:value="line.qty" placeholder="数量" :min="0.01" style="width: 100px" />
            <a-input v-model:value="line.supplierId" placeholder="建议供应商 ID" style="flex: 1" />
            <a-button type="link" danger size="small" @click="createForm.lines.splice(i, 1)" :disabled="createForm.lines.length <= 1">删除</a-button>
          </div>
          <a-button type="dashed" block @click="createForm.lines.push({ sku: '', qty: 1, supplierId: '' })">
            <template #icon><PlusOutlined /></template>加一行
          </a-button>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 转单预览 -->
    <a-modal v-model:open="convertOpen" title="转采购单（按供应商拆单）" @ok="submitConvert" :confirm-loading="submitting" width="560px" destroy-on-close>
      <p class="convert-tip">将按建议供应商把行项拆分合并为多个采购单（草稿态，补价后走审批）。</p>
      <div v-if="convertPreview.length">
        <div v-for="(g, i) in convertPreview" :key="i" class="convert-group">
          <a-tag color="blue">供应商 {{ g.supplierId }}</a-tag>
          <span class="convert-lines">{{ g.skus.join('、') }}</span>
        </div>
      </div>
    </a-modal>

    <!-- 转单结果 -->
    <a-modal v-model:open="resultOpen" title="转单成功" :footer="null" width="560px">
      <a-result status="success" :title="`已创建 ${convertResult.length} 张采购单`">
        <template #extra>
          <div class="result-list">
            <div v-for="po in convertResult" :key="po.poId" class="result-item">
              <code>{{ po.poNo }}</code>
              <span class="muted">供应商 {{ po.supplierId }} · {{ po.lineCount }} 行 · 草稿</span>
            </div>
          </div>
          <a-button type="primary" @click="gotoPo">去补价格/提交审批</a-button>
        </template>
      </a-result>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { listReq, getReq, createReq, confirmReq, cancelReq, convertReq } from '@/api/procurement'
import type { ReqView } from '@/api/procurement'

const router = useRouter()

const columns = [
  { title: '需求单号', key: 'reqNo', width: 170 },
  { title: '状态', key: 'status', width: 140 },
  { title: '来源', key: 'source', width: 90 },
  { title: '行项', dataIndex: 'lineCount', width: 80 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 240 }
]

const lineColumns = [
  { title: 'SKU', dataIndex: 'sku', width: 130 },
  { title: '需求量', dataIndex: 'qty', width: 90 },
  { title: '建议供应商', dataIndex: 'supplierId', ellipsis: true },
  { title: '已转', dataIndex: 'convertedQty', width: 80 },
  { title: '待转', key: 'pending', width: 110 }
]

const reqs = ref<ReqView[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)

const query = reactive({
  pageNum: 1, pageSize: 20,
  status: undefined as string | undefined, keyword: ''
})

async function loadReqs() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: query.pageSize }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const result = await listReq(params)
    reqs.value = result.rows
    total.value = result.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadReqs()
}

// ===== 详情 =====
const detailOpen = ref(false)
const detailReq = ref<ReqView | null>(null)

async function openDetail(record: ReqView) {
  try {
    detailReq.value = await getReq(record.requisitionId)
    detailOpen.value = true
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载详情失败')
  }
}

// ===== 确认/取消 =====
async function doConfirm(req: ReqView) {
  try {
    await confirmReq(req.requisitionId)
    message.success('已确认，可转采购单')
    await loadReqs()
    if (detailOpen.value && detailReq.value) detailReq.value = await getReq(req.requisitionId)
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doCancel(req: ReqView) {
  try {
    await cancelReq(req.requisitionId)
    message.success('已取消')
    await loadReqs()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

// ===== 转单 =====
const convertOpen = ref(false)
const convertTarget = ref<ReqView | null>(null)
const convertPreview = ref<{ supplierId: string; skus: string[] }[]>([])
const resultOpen = ref(false)
const convertResult = ref<{ poId: string; poNo: string; supplierId: string; lineCount: number }[]>([])

function openConvert(req: ReqView) {
  convertTarget.value = req
  // 客户端预览：按供应商归组
  const groups: Record<string, string[]> = {}
  for (const line of req.lines) {
    if (Number(line.pending) > 0) {
      ;(groups[line.supplierId] = groups[line.supplierId] || []).push(line.sku)
    }
  }
  convertPreview.value = Object.entries(groups).map(([supplierId, skus]) => ({ supplierId, skus }))
  convertOpen.value = true
}

async function submitConvert() {
  if (!convertTarget.value) return
  submitting.value = true
  try {
    const result = await convertReq(convertTarget.value.requisitionId)
    convertResult.value = result.pos
    convertOpen.value = false
    resultOpen.value = true
    await loadReqs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '转单失败')
  } finally {
    submitting.value = false
  }
}

function gotoPo() {
  resultOpen.value = false
  router.push('/po')
}

// ===== 新建 =====
const createOpen = ref(false)
const createForm = reactive({
  remark: '',
  lines: [{ sku: '', qty: 1, supplierId: '' }] as { sku: string; qty: number; supplierId: string }[]
})

function openCreate() {
  Object.assign(createForm, { remark: '', lines: [{ sku: '', qty: 1, supplierId: '' }] })
  createOpen.value = true
}

async function submitCreate() {
  const validLines = createForm.lines.filter(l => l.sku.trim() && l.qty > 0 && l.supplierId.trim())
  if (validLines.length === 0) {
    message.warning('至少一行有效行项（SKU + 数量 + 建议供应商）')
    return
  }
  submitting.value = true
  try {
    await createReq({ remark: createForm.remark || undefined, lines: validLines })
    message.success('需求已创建（草稿）')
    createOpen.value = false
    await loadReqs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '创建失败')
  } finally {
    submitting.value = false
  }
}

// ===== 展示辅助 =====
function statusLabel(s: string) {
  const map: Record<string, string> = {
    DRAFT: '草稿', CONFIRMED: '已确认', CONVERTED: '已转出', CANCELLED: '已取消'
  }
  return map[s] || s
}

function statusColor(s: string) {
  const map: Record<string, string> = {
    DRAFT: 'default', CONFIRMED: 'processing', CONVERTED: 'success', CANCELLED: 'red'
  }
  return map[s] || 'default'
}

onMounted(loadReqs)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.req-no { font-family: monospace; font-weight: 500; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.line-row { display: flex; gap: 8px; margin-bottom: 8px; align-items: center; }
.convert-tip { color: #999; font-size: 13px; margin-bottom: 12px; }
.convert-group { margin-bottom: 8px; }
.convert-lines { margin-left: 8px; color: #666; font-size: 13px; }
.result-list { text-align: left; margin-bottom: 16px; }
.result-item { padding: 4px 0; display: flex; gap: 12px; align-items: center; }
.muted { color: #999; font-size: 12px; }
</style>
