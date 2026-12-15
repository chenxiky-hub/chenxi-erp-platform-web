<template>
  <div class="po-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">采购单管理</h2>
          <p class="subtitle">请购 → 审批 → 下推 → 盖章回传 → 收货 → 对账结算 · 状态机守卫</p>
        </div>
        <a-space wrap>
          <a-button @click="openOverdue"><template #icon><BellOutlined /></template>逾期催交</a-button>
          <a-button @click="loadPos" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'procurement:po:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>新建采购单
          </a-button>
        </a-space>
      </div>

      <!-- 状态步骤说明 -->
      <a-steps :current="statusStepIndex" size="small" class="flow-steps" v-if="statusFilter">
        <a-step v-for="(s, i) in flowSteps" :key="i" :title="s.label" />
      </a-steps>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 150px" allow-clear @change="onSearch">
          <a-select-option v-for="s in statusOptions" :key="s.value" :value="s.value">{{ s.label }}</a-select-option>
        </a-select>
        <a-input-search
          v-model:value="query.keyword"
          placeholder="搜索 PO 单号 / 备注"
          style="width: 240px"
          allow-clear
          @search="onSearch"
        />
        <span class="total-hint">共 {{ total }} 单</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="pos"
        :loading="loading"
        row-key="poId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadPos() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'poNo'">
            <a class="po-no" @click="openDetail(record)">{{ record.poNo }}</a>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'totalAmount'">
            <span class="amount">{{ record.currency }} {{ record.totalAmount }}</span>
          </template>
          <template v-else-if="column.key === 'promisedDate'">
            <span v-if="record.overdue" class="overdue-date">
              {{ record.promisedDate }}<br/><a-tag color="red" style="margin:0">逾期</a-tag>
            </span>
            <span v-else-if="record.promisedDate">{{ record.promisedDate }}</span>
            <span v-else class="muted">未定</span>
          </template>
          <template v-else-if="column.key === 'lineCount'">
            {{ record.lineCount }} 行
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
              <a-button v-if="record.status === 'DRAFT'" v-permission="'procurement:po:edit'" type="link" size="small" @click="doSubmit(record)">提交审批</a-button>
              <a-button v-if="record.status === 'SUBMITTED'" v-permission="'procurement:po:approve'" type="link" size="small" @click="doApprove(record, true)">通过</a-button>
              <a-button v-if="record.status === 'SUBMITTED'" v-permission="'procurement:po:approve'" type="link" size="small" danger @click="doApprove(record, false)">驳回</a-button>
              <a-button v-if="record.status === 'APPROVED'" v-permission="'procurement:po:issue'" type="link" size="small" @click="openIssue(record)">下推</a-button>
              <a-button v-if="record.status === 'ISSUED'" v-permission="'procurement:po:edit'" type="link" size="small" @click="openSeal(record)">盖章回传</a-button>
              <a-button v-if="record.status === 'SEALED' || record.status === 'PARTIAL'" v-permission="'procurement:po:receive'" type="link" size="small" @click="openDetail(record, 'receive')">收货</a-button>
              <a-button v-if="record.status === 'RECEIVED'" v-permission="'procurement:po:settle'" type="link" size="small" @click="doSettle(record)">结算</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- PO 详情抽屉 -->
    <a-drawer v-model:open="detailOpen" :title="detailPo?.poNo || 'PO 详情'" width="640" destroy-on-close>
      <template v-if="detailPo">
        <a-descriptions title="基本信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="状态">
            <a-tag :color="statusColor(detailPo.status)">{{ statusLabel(detailPo.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="金额">{{ detailPo.currency }} {{ detailPo.totalAmount }}</a-descriptions-item>
          <a-descriptions-item label="供应商" :span="2"><code>{{ detailPo.supplierId }}</code></a-descriptions-item>
          <a-descriptions-item label="审批单号">{{ detailPo.approvalId || '—' }}</a-descriptions-item>
          <a-descriptions-item label="盖章文件">{{ detailPo.sealFileUrl || '—' }}</a-descriptions-item>
          <a-descriptions-item label="承诺交期">
            <span v-if="detailPo.overdue" class="overdue-date">
              <a-tag color="red">逾期</a-tag>{{ detailPo.promisedDate }}
            </span>
            <span v-else>{{ detailPo.promisedDate || '未定' }}</span>
          </a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ detailPo.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">行项（{{ detailPo.lines.length }}）</h4>
          <a-table :columns="lineColumns" :data-source="detailPo.lines" :pagination="false" size="small" row-key="lineId">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'receive'">
                <a-space v-if="canReceive" :size="4">
                  <a-input-number v-model:value="receiveQty[record.lineId]" size="small" :min="0.01" style="width: 85px" placeholder="到货" />
                  <a-input-number v-model:value="rejectedQty[record.lineId]" size="small" :min="0" style="width: 85px" placeholder="不良" />
                  <a-button v-permission="'procurement:po:receive'" size="small" type="primary"
                    :disabled="!receiveQty[record.lineId]" @click="doReceive(record)">收货</a-button>
                </a-space>
                <span v-else class="muted">—</span>
              </template>
              <template v-else-if="column.key === 'rejectedQty'">
                <a-tag v-if="Number(record.rejectedQty) > 0" color="red">{{ record.rejectedQty }}</a-tag>
                <span v-else class="muted">0</span>
              </template>
              <template v-else-if="column.key === 'progress'">
                {{ record.receivedQty }} / {{ record.qty }}
                <a-tag v-if="Number(record.receivedQty) >= Number(record.qty)" color="green" style="margin-left:4px">齐</a-tag>
              </template>
            </template>
          </a-table>
        </div>

        <!-- 快捷操作 -->
        <div class="detail-actions">
          <a-space wrap>
            <a-button v-if="detailPo.status === 'DRAFT'" v-permission="'procurement:po:edit'" type="primary" @click="doSubmit(detailPo)">提交审批</a-button>
            <a-button v-if="detailPo.status === 'SUBMITTED'" v-permission="'procurement:po:approve'" type="primary" @click="doApprove(detailPo, true)">审批通过</a-button>
            <a-button v-if="detailPo.status === 'SUBMITTED'" v-permission="'procurement:po:approve'" danger @click="doApprove(detailPo, false)">驳回</a-button>
            <a-button v-if="detailPo.status === 'APPROVED'" v-permission="'procurement:po:issue'" type="primary" @click="openIssue(detailPo)">下推供应商</a-button>
            <a-button v-if="detailPo.status === 'ISSUED'" v-permission="'procurement:po:edit'" type="primary" @click="openSeal(detailPo)">盖章回传</a-button>
            <a-button v-if="detailPo.status === 'RECEIVED'" v-permission="'procurement:po:settle'" type="primary" @click="doSettle(detailPo)">对账结算</a-button>
          </a-space>
        </div>
      </template>
    </a-drawer>

    <!-- 新建 PO -->
    <a-modal v-model:open="createOpen" title="新建采购单" @ok="submitCreate" :confirm-loading="submitting" width="640px" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="供应商身份 ID" required>
          <a-input v-model:value="createForm.supplierId" placeholder="如 id-supplier-001（身份域 identityId）" />
        </a-form-item>
        <a-form-item label="币种">
          <a-select v-model:value="createForm.currency" style="width: 120px">
            <a-select-option value="CNY">CNY</a-select-option>
            <a-select-option value="USD">USD</a-select-option>
            <a-select-option value="EUR">EUR</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="备注"><a-input v-model:value="createForm.remark" placeholder="选填" /></a-form-item>
        <a-form-item label="行项" required>
          <div v-for="(line, i) in createForm.lines" :key="i" class="line-row">
            <a-input v-model:value="line.sku" placeholder="SKU" style="width: 160px" />
            <a-input-number v-model:value="line.qty" placeholder="数量" :min="0.01" style="width: 110px" />
            <a-input-number v-model:value="line.unitPrice" placeholder="单价" :min="0" style="width: 110px" />
            <a-input v-model:value="line.remark" placeholder="备注（选填）" style="flex: 1" />
            <a-button type="link" danger size="small" @click="createForm.lines.splice(i, 1)" :disabled="createForm.lines.length <= 1">删除</a-button>
          </div>
          <a-button type="dashed" block @click="createForm.lines.push({ sku: '', qty: 1, unitPrice: 1, remark: '' })">
            <template #icon><PlusOutlined /></template>加一行
          </a-button>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 下推（带交期） -->
    <a-modal v-model:open="issueOpen" title="下推供应商" @ok="submitIssue" :confirm-loading="submitting" destroy-on-close>
      <p class="seal-tip">下推即 PO 正式发给供应商。请填写承诺交期——逾期会进催交清单。</p>
      <a-form layout="vertical">
        <a-form-item label="承诺交期" required>
          <a-date-picker v-model:value="issueDate" style="width: 100%" value-format="YYYY-MM-DD" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 逾期催交清单 -->
    <a-modal v-model:open="overdueOpen" title="逾期催交清单" :footer="null" width="720px">
      <p class="seal-tip">已下推未收齐且超过承诺交期的 PO（催交 Agent 的数据底座）。</p>
      <a-table :columns="overdueColumns" :data-source="overdueRows" :loading="overdueLoading"
               :pagination="false" size="small" row-key="poId">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'overdueDays'">
            <a-tag color="red">逾期 {{ record.overdueDays }} 天</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
        </template>
      </a-table>
    </a-modal>

    <!-- 盖章回传 -->
    <a-modal v-model:open="sealOpen" title="盖章回传" @ok="submitSeal" :confirm-loading="submitting" destroy-on-close>
      <p class="seal-tip">上传/填写供应商盖章回传的 PO 文件地址，确认后该单可安排收货。</p>
      <a-form layout="vertical">
        <a-form-item label="盖章文件 URL" required>
          <a-input v-model:value="sealUrl" placeholder="如 https://files/po-seal-xxx.pdf" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { BellOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import {
  listPo, getPo, createPo, submitPo, approvePo, rejectPo, sealPo, settlePo,
  issuePoWithDate, receivePoWithQc, listOverduePo
} from '@/api/procurement'
import type { PoView } from '@/api/procurement'

const columns = [
  { title: 'PO 单号', key: 'poNo', width: 160 },
  { title: '状态', key: 'status', width: 100 },
  { title: '金额', key: 'totalAmount', width: 120 },
  { title: '交期', key: 'promisedDate', width: 110 },
  { title: '行项', key: 'lineCount', width: 70 },
  { title: '供应商', dataIndex: 'supplierId', ellipsis: true },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 280 }
]

const lineColumns = [
  { title: 'SKU', dataIndex: 'sku', width: 130 },
  { title: '数量', dataIndex: 'qty', width: 80 },
  { title: '单价', dataIndex: 'unitPrice', width: 80 },
  { title: '金额', dataIndex: 'amount', width: 90 },
  { title: '收货进度', key: 'progress', width: 110 },
  { title: '不良', key: 'rejectedQty', width: 70 },
  { title: '质检收货', key: 'receive', width: 240 }
]

const statusOptions = [
  { value: 'DRAFT', label: '草稿' },
  { value: 'SUBMITTED', label: '待审批' },
  { value: 'APPROVED', label: '已审批' },
  { value: 'ISSUED', label: '已下推' },
  { value: 'SEALED', label: '已盖章' },
  { value: 'PARTIAL', label: '部分收货' },
  { value: 'RECEIVED', label: '已收货' },
  { value: 'SETTLED', label: '已结算' },
  { value: 'REJECTED', label: '已驳回' }
]

const flowSteps = [
  { value: 'DRAFT', label: '草稿' },
  { value: 'SUBMITTED', label: '审批' },
  { value: 'ISSUED', label: '下推' },
  { value: 'SEALED', label: '盖章' },
  { value: 'RECEIVED', label: '收货' },
  { value: 'SETTLED', label: '结算' }
]

const overdueColumns = [
  { title: 'PO 单号', dataIndex: 'poNo', width: 150 },
  { title: '供应商', dataIndex: 'supplierId', ellipsis: true },
  { title: '状态', key: 'status', width: 100 },
  { title: '交期', dataIndex: 'promisedDate', width: 100 },
  { title: '金额', key: 'totalAmount', width: 110 },
  { title: '逾期', key: 'overdueDays', width: 100 }
]

const pos = ref<PoView[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)

const query = reactive({
  pageNum: 1, pageSize: 20,
  status: undefined as string | undefined, keyword: ''
})

const statusFilter = computed(() => !!query.status)
const statusStepIndex = computed(() => {
  const idx = flowSteps.findIndex(s => s.value === query.status)
  return idx === -1 ? 0 : idx
})

async function loadPos() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: query.pageSize }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const result = await listPo(params)
    pos.value = result.rows
    total.value = result.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadPos()
}

// ===== 详情 =====
const detailOpen = ref(false)
const detailPo = ref<PoView | null>(null)
const receiveQty = reactive<Record<string, number | undefined>>({})
const rejectedQty = reactive<Record<string, number | undefined>>({})

const canReceive = computed(() =>
  detailPo.value && (detailPo.value.status === 'SEALED' || detailPo.value.status === 'PARTIAL'))

async function openDetail(record: PoView, focus?: string) {
  try {
    detailPo.value = await getPo(record.poId)
    detailOpen.value = true
    if (focus === 'receive') {
      message.info('在行项右侧输入收货数量并点击「收货」')
    }
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载详情失败')
  }
}

// ===== 状态流转 =====
async function doSubmit(po: PoView) {
  try {
    await submitPo(po.poId)
    message.success('已提交审批')
    await loadPos()
    if (detailOpen.value) detailPo.value = await getPo(po.poId)
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doApprove(po: PoView, pass: boolean) {
  try {
    if (pass) {
      await approvePo(po.poId)
      message.success('审批通过')
    } else {
      await rejectPo(po.poId)
      message.success('已驳回')
    }
    await loadPos()
    if (detailOpen.value) detailPo.value = await getPo(po.poId)
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doSettle(po: PoView) {
  try {
    await settlePo(po.poId)
    message.success('已对账结算（终态）')
    await loadPos()
    if (detailOpen.value) detailPo.value = await getPo(po.poId)
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doReceive(line: any) {
  if (!detailPo.value || !receiveQty[line.lineId]) return
  try {
    const arrived = receiveQty[line.lineId]!
    const rejected = rejectedQty[line.lineId] || 0
    await receivePoWithQc(detailPo.value.poId, line.lineId, arrived, rejected)
    message.success(rejected > 0
      ? `行项 ${line.sku} 收货成功（良品 ${arrived - rejected}，不良 ${rejected} 待退换）`
      : `行项 ${line.sku} 收货成功`)
    receiveQty[line.lineId] = undefined
    rejectedQty[line.lineId] = undefined
    detailPo.value = await getPo(detailPo.value.poId)
    await loadPos()
  } catch (e: any) { message.error(e?.message || '收货失败') }
}

// ===== 盖章 =====
const sealOpen = ref(false)
const sealUrl = ref('')
const sealTarget = ref<PoView | null>(null)

function openSeal(po: PoView) {
  sealTarget.value = po
  sealUrl.value = ''
  sealOpen.value = true
}

async function submitSeal() {
  if (!sealUrl.value.trim()) {
    message.warning('请填写盖章文件 URL')
    return
  }
  submitting.value = true
  try {
    await sealPo(sealTarget.value!.poId, sealUrl.value.trim())
    message.success('盖章回传完成，可安排收货')
    sealOpen.value = false
    await loadPos()
    if (detailOpen.value && detailPo.value) detailPo.value = await getPo(detailPo.value.poId)
  } catch (e: any) {
    message.error(e?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// ===== 下推（带交期） =====
const issueOpen = ref(false)
const issueTarget = ref<PoView | null>(null)
const issueDate = ref('')

function openIssue(po: PoView) {
  issueTarget.value = po
  // 默认建议：14 天后（电商常用补货周期）
  const d = new Date()
  d.setDate(d.getDate() + 14)
  issueDate.value = d.toISOString().slice(0, 10)
  issueOpen.value = true
}

async function submitIssue() {
  if (!issueDate.value) {
    message.warning('请填写承诺交期（电商断货=断销售）')
    return
  }
  submitting.value = true
  try {
    await issuePoWithDate(issueTarget.value!.poId, issueDate.value)
    message.success(`已下推，承诺交期 ${issueDate.value}（在途事件已发布）`)
    issueOpen.value = false
    await loadPos()
    if (detailOpen.value && detailPo.value) detailPo.value = await getPo(detailPo.value.poId)
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// ===== 逾期清单 =====
const overdueOpen = ref(false)
const overdueRows = ref<(PoView & { overdueDays: number })[]>([])
const overdueTotal = ref(0)
const overdueLoading = ref(false)

async function openOverdue() {
  overdueOpen.value = true
  overdueLoading.value = true
  try {
    const r = await listOverduePo({ pageSize: 50 })
    overdueRows.value = r.rows
    overdueTotal.value = r.total
  } catch (e: any) {
    message.error(e?.message || '加载失败')
  } finally {
    overdueLoading.value = false
  }
}

// ===== 新建 =====
const createOpen = ref(false)
const createForm = reactive({
  supplierId: '', currency: 'CNY', remark: '',
  lines: [{ sku: '', qty: 1, unitPrice: 1, remark: '' }] as { sku: string; qty: number; unitPrice: number; remark: string }[]
})

function openCreate() {
  Object.assign(createForm, {
    supplierId: '', currency: 'CNY', remark: '',
    lines: [{ sku: '', qty: 1, unitPrice: 1, remark: '' }]
  })
  createOpen.value = true
}

async function submitCreate() {
  if (!createForm.supplierId.trim()) {
    message.warning('请填写供应商')
    return
  }
  const validLines = createForm.lines.filter(l => l.sku.trim() && l.qty > 0)
  if (validLines.length === 0) {
    message.warning('至少一行有效的行项（SKU + 数量）')
    return
  }
  submitting.value = true
  try {
    await createPo({
      supplierId: createForm.supplierId.trim(),
      currency: createForm.currency,
      remark: createForm.remark || undefined,
      lines: validLines
    })
    message.success('采购单已创建（草稿）')
    createOpen.value = false
    await loadPos()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '创建失败')
  } finally {
    submitting.value = false
  }
}

// ===== 展示辅助 =====
function statusLabel(s: string) {
  return statusOptions.find(o => o.value === s)?.label || s
}

function statusColor(s: string) {
  const map: Record<string, string> = {
    DRAFT: 'default', SUBMITTED: 'processing', APPROVED: 'cyan',
    ISSUED: 'blue', SEALED: 'geekblue', PARTIAL: 'orange',
    RECEIVED: 'green', SETTLED: 'success', REJECTED: 'red'
  }
  return map[s] || 'default'
}

onMounted(loadPos)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.flow-steps { margin-bottom: 16px; }
.po-no { font-family: monospace; font-weight: 500; }
.amount { font-family: monospace; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.detail-actions { margin-top: 8px; padding-top: 12px; border-top: 1px solid #f0f0f0; }
.line-row { display: flex; gap: 8px; margin-bottom: 8px; align-items: center; }
.muted { color: #ccc; }
.seal-tip { color: #999; font-size: 13px; margin-bottom: 12px; }
.overdue-date { color: #ff4d4f; line-height: 1.4; }
</style>
