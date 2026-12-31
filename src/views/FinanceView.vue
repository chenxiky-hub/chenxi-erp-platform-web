<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">财务中心</h2>
          <p class="subtitle">scOrderNo 三单核对（订单/账单/物流费）· 差异归类 · 实际毛利 · 付款</p>
        </div>
      </div>

      <a-tabs v-model:activeKey="activeTab">
        <!-- ===== 对账 ===== -->
        <a-tab-pane key="recon" tab="三单核对">
          <div class="search-bar">
            <a-select v-model:value="reconQuery.reconStatus" placeholder="核对结果" style="width: 110px" allow-clear @change="loadRecons">
              <a-select-option :value="1">一致</a-select-option>
              <a-select-option :value="2">不一致</a-select-option>
            </a-select>
            <a-input-search v-model:value="reconQuery.keyword" placeholder="scOrderNo" style="width: 170px" allow-clear @search="loadRecons" />
            <a-button v-permission="'finance:bill:add'" size="small" @click="billOpen = true">账单接入</a-button>
            <a-button v-permission="'finance:recon:run'" type="primary" size="small" @click="reconOpen = true">发起核对</a-button>
          </div>
          <a-table :columns="reconColumns" :data-source="recons" :loading="reconLoading" row-key="reconId"
            :pagination="{ pageSize: 10, total: reconTotal, onChange: (p: number) => { reconQuery.pageNum = p; loadRecons() } }" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'scOrderNo'">
                <code class="kv">{{ record.scOrderNo }}</code>
              </template>
              <template v-else-if="column.key === 'amounts'">
                订单 {{ record.orderAmount ?? '—' }} · 账单 {{ record.billNet ?? '—' }} · 运费 {{ record.logisticsFee ?? '—' }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="record.reconStatus === 1 ? 'green' : 'red'">{{ record.reconStatusLabel }}</a-tag>
              </template>
              <template v-else-if="column.key === 'diff'">
                <a-tag v-if="record.diffType" color="orange">{{ record.diffTypeLabel }}</a-tag>
                <span v-if="record.diffAmount != null && record.diffAmount !== 0" class="diff-amt">{{ record.diffAmount }}</span>
                <div v-if="record.diffDetail" class="muted small">{{ record.diffDetail }}</div>
              </template>
              <template v-else-if="column.key === 'profit'">
                <b v-if="record.grossProfit != null" class="profit">{{ record.grossProfit }}</b>
                <span v-else class="muted">—</span>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ===== 付款 ===== -->
        <a-tab-pane key="payment" tab="付款单">
          <div class="search-bar">
            <a-select v-model:value="payQuery.status" placeholder="状态" style="width: 120px" allow-clear @change="loadPayments">
              <a-select-option v-for="s in payStatuses" :key="s" :value="s">{{ payStatusLabel(s) }}</a-select-option>
            </a-select>
            <a-select v-model:value="payQuery.payeeType" placeholder="收款方" style="width: 110px" allow-clear @change="loadPayments">
              <a-select-option value="SUPPLIER">供应商</a-select-option>
              <a-select-option value="CARRIER">物流商</a-select-option>
              <a-select-option value="PLATFORM">平台</a-select-option>
            </a-select>
            <a-button v-permission="'finance:payment:add'" type="primary" size="small" @click="payCreateOpen = true">新建付款</a-button>
          </div>
          <a-table :columns="payColumns" :data-source="payments" :loading="payLoading" row-key="paymentId"
            :pagination="{ pageSize: 10, total: payTotal, onChange: (p: number) => { payQuery.pageNum = p; loadPayments() } }" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'paymentNo'">
                <code class="kv">{{ record.paymentNo }}</code>
              </template>
              <template v-else-if="column.key === 'payee'">
                <a-tag :color="payeeColor(record.payeeType)">{{ payeeLabel(record.payeeType) }}</a-tag> {{ record.payeeCode }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="payStatusColor(record.status)">{{ payStatusLabel(record.status) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space size="small">
                  <a-button v-if="record.status === 'DRAFT'" v-permission="'finance:payment:submit'"
                    type="link" size="small" @click="doPayAction(record, 'submit', '提交')">提交</a-button>
                  <a-button v-if="record.status === 'SUBMITTED'" v-permission="'finance:payment:approve'"
                    type="link" size="small" @click="doPayAction(record, 'approve', '审批')">审批</a-button>
                  <a-button v-if="record.status === 'APPROVED'" v-permission="'finance:payment:pay'"
                    type="link" size="small" @click="doPayAction(record, 'pay', '支付')">支付</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 账单接入 -->
    <a-modal v-model:open="billOpen" title="平台账单接入" @ok="submitBill" :confirm-loading="submitting" width="520px" destroy-on-close>
      <a-form layout="vertical">
        <a-row :gutter="12">
          <a-col :span="12"><a-form-item label="平台" required>
            <a-select v-model:value="billForm.platform">
              <a-select-option value="EBAY">EBAY</a-select-option>
              <a-select-option value="AMAZON">AMAZON</a-select-option>
              <a-select-option value="TEMU">TEMU</a-select-option>
            </a-select></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="scOrderNo" required><a-input v-model:value="billForm.scOrderNo" /></a-form-item></a-col>
        </a-row>
        <a-form-item label="平台总收入（gross）" required><a-input-number v-model:value="billForm.grossAmount" :min="0" style="width: 100%" /></a-form-item>
        <a-row :gutter="12">
          <a-col :span="8"><a-form-item label="佣金"><a-input-number v-model:value="billForm.commission" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="广告费"><a-input-number v-model:value="billForm.adsFee" :min="0" style="width:100%" /></a-form-item></a-col>
          <a-col :span="8"><a-form-item label="仓储费"><a-input-number v-model:value="billForm.storageFee" :min="0" style="width:100%" /></a-form-item></a-col>
        </a-row>
        <a-form-item label="账单原始单号（幂等键）"><a-input v-model:value="billForm.rawRef" placeholder="如 EBAY-BILL-1" /></a-form-item>
        <a-alert type="info" show-icon message="净结算自动计算 = gross − 佣金 − 广告 − 仓储 − 退款 − 税" />
      </a-form>
    </a-modal>

    <!-- 发起核对 -->
    <a-modal v-model:open="reconOpen" title="发起三单核对" @ok="submitRecon" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="scOrderNo" required><a-input v-model:value="reconForm.scOrderNo" /></a-form-item>
        <a-form-item label="平台" required>
          <a-select v-model:value="reconForm.platform">
            <a-select-option value="EBAY">EBAY</a-select-option>
            <a-select-option value="AMAZON">AMAZON</a-select-option>
            <a-select-option value="TEMU">TEMU</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="trackingNo（拉物流费）"><a-input v-model:value="reconForm.trackingNo" placeholder="可选，填了算三单" /></a-form-item>
        <a-alert type="info" show-icon message="① 订单金额（交易域）② 账单净额 ③ 物流实际费——自动拉数核对" />
      </a-form>
    </a-modal>

    <!-- 新建付款 -->
    <a-modal v-model:open="payCreateOpen" title="新建付款单" @ok="submitPayment" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-row :gutter="12">
          <a-col :span="12"><a-form-item label="收款方类型" required>
            <a-select v-model:value="payForm.payeeType">
              <a-select-option value="SUPPLIER">供应商</a-select-option>
              <a-select-option value="CARRIER">物流商</a-select-option>
              <a-select-option value="PLATFORM">平台</a-select-option>
            </a-select></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="收款方编码" required><a-input v-model:value="payForm.payeeCode" placeholder="SUP-001" /></a-form-item></a-col>
        </a-row>
        <a-row :gutter="12">
          <a-col :span="12"><a-form-item label="关联单据类型">
            <a-select v-model:value="payForm.refType">
              <a-select-option value="PO">采购单</a-select-option>
              <a-select-option value="SHIPMENT_FEE">运费</a-select-option>
              <a-select-option value="PLATFORM_BILL">平台账单</a-select-option>
            </a-select></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="关联单号"><a-input v-model:value="payForm.refNo" placeholder="PO-1（幂等）" /></a-form-item></a-col>
        </a-row>
        <a-row :gutter="12">
          <a-col :span="12"><a-form-item label="金额" required><a-input-number v-model:value="payForm.amount" :min="0.01" style="width:100%" /></a-form-item></a-col>
          <a-col :span="12"><a-form-item label="币种">
            <a-select v-model:value="payForm.currency">
              <a-select-option value="CNY">CNY</a-select-option>
              <a-select-option value="USD">USD</a-select-option>
            </a-select></a-form-item></a-col>
        </a-row>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  listRecons, runReconcile, ingestBill, listPayments, createPayment, submitPayment as submitPaymentApi, approvePayment, payPayment,
  type ReconView, type PaymentView
} from '@/api/domains'

const activeTab = ref('recon')

// ===== 对账 =====
const reconColumns = [
  { title: 'scOrderNo', key: 'scOrderNo', width: 150 },
  { title: '三单金额', key: 'amounts', width: 260 },
  { title: '结果', key: 'status', width: 80 },
  { title: '差异', key: 'diff', ellipsis: true },
  { title: '实际毛利', key: 'profit', width: 90 }
]
const recons = ref<ReconView[]>([])
const reconTotal = ref(0)
const reconLoading = ref(false)
const reconQuery = reactive({ pageNum: 1, reconStatus: undefined as number | undefined, keyword: '' })

async function loadRecons() {
  reconLoading.value = true
  try {
    const params: Record<string, any> = { pageNum: reconQuery.pageNum, pageSize: 10 }
    if (reconQuery.reconStatus != null) params.reconStatus = reconQuery.reconStatus
    if (reconQuery.keyword?.trim()) params.keyword = reconQuery.keyword.trim()
    const r = await listRecons(params)
    recons.value = r.rows
    reconTotal.value = r.total
  } catch (e: any) { message.error(e?.message || '加载失败') } finally { reconLoading.value = false }
}

const billOpen = ref(false)
const billForm = reactive({ platform: 'EBAY', scOrderNo: '', grossAmount: 100, commission: 0, adsFee: 0, storageFee: 0, rawRef: '' })

async function submitBill() {
  if (!billForm.scOrderNo.trim() || billForm.grossAmount <= 0) { message.warning('请填写 scOrderNo 与金额'); return }
  submitting.value = true
  try {
    await ingestBill({ ...billForm, scOrderNo: billForm.scOrderNo.trim(), rawRef: billForm.rawRef || undefined })
    message.success('账单已接入（净额自动计算）')
    billOpen.value = false
    await loadRecons()
  } catch (e: any) { message.error(e?.message || '接入失败') } finally { submitting.value = false }
}

const reconOpen = ref(false)
const reconForm = reactive({ scOrderNo: '', platform: 'EBAY', trackingNo: '' })

async function submitRecon() {
  if (!reconForm.scOrderNo.trim()) { message.warning('请填写 scOrderNo'); return }
  submitting.value = true
  try {
    const r = await runReconcile({ ...reconForm, scOrderNo: reconForm.scOrderNo.trim(), trackingNo: reconForm.trackingNo || undefined })
    message.success(`核对完成：${r.reconStatusLabel}${r.diffType ? '（' + r.diffTypeLabel + '）' : ''}`)
    reconOpen.value = false
    activeTab.value = 'recon'
    await loadRecons()
  } catch (e: any) { message.error(e?.message || '核对失败') } finally { submitting.value = false }
}

// ===== 付款 =====
const payStatuses = ['DRAFT', 'SUBMITTED', 'APPROVED', 'PAID', 'REJECTED']
const payColumns = [
  { title: '付款单号', key: 'paymentNo', width: 150 },
  { title: '收款方', key: 'payee', width: 160 },
  { title: '关联单据', key: 'ref', width: 150, customRender: ({ record }: any) => record.refNo ? `${record.refType || ''} ${record.refNo}` : '—' },
  { title: '金额', key: 'amount', width: 100, customRender: ({ record }: any) => `${record.amount} ${record.currency}` },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140 }
]
const payments = ref<PaymentView[]>([])
const payTotal = ref(0)
const payLoading = ref(false)
const payQuery = reactive({ pageNum: 1, status: undefined as string | undefined, payeeType: undefined as string | undefined })

async function loadPayments() {
  payLoading.value = true
  try {
    const params: Record<string, any> = { pageNum: payQuery.pageNum, pageSize: 10 }
    if (payQuery.status) params.status = payQuery.status
    if (payQuery.payeeType) params.payeeType = payQuery.payeeType
    const r = await listPayments(params)
    payments.value = r.rows
    payTotal.value = r.total
  } catch (e: any) { message.error(e?.message || '加载失败') } finally { payLoading.value = false }
}

const payCreateOpen = ref(false)
const payForm = reactive({ payeeType: 'SUPPLIER', payeeCode: '', refType: 'PO', refNo: '', amount: 100, currency: 'CNY' })

async function submitPayment() {
  if (!payForm.payeeCode.trim() || payForm.amount <= 0) { message.warning('请填写收款方与金额'); return }
  submitting.value = true
  try {
    await createPayment({ ...payForm, payeeCode: payForm.payeeCode.trim() })
    message.success('付款单已创建（DRAFT）')
    payCreateOpen.value = false
    await loadPayments()
  } catch (e: any) { message.error(e?.message || '创建失败') } finally { submitting.value = false }
}

async function doPayAction(record: PaymentView, action: 'submit' | 'approve' | 'pay', tip: string) {
  try {
    const fn = action === 'submit' ? submitPaymentApi : action === 'approve' ? approvePayment : payPayment
    await fn(record.paymentId)
    message.success(`${tip}成功`)
    await loadPayments()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

const submitting = ref(false)

function payStatusLabel(s: string) {
  const m: Record<string, string> = { DRAFT: '草稿', SUBMITTED: '已提交', APPROVED: '已审批', PAID: '已支付', REJECTED: '已驳回' }
  return m[s] || s
}
function payStatusColor(s: string) {
  const m: Record<string, string> = { DRAFT: 'default', SUBMITTED: 'processing', APPROVED: 'blue', PAID: 'green', REJECTED: 'error' }
  return m[s] || 'default'
}
function payeeLabel(t: string) {
  const m: Record<string, string> = { SUPPLIER: '供应商', CARRIER: '物流商', PLATFORM: '平台' }
  return m[t] || t
}
function payeeColor(t: string) {
  const m: Record<string, string> = { SUPPLIER: 'blue', CARRIER: 'purple', PLATFORM: 'orange' }
  return m[t] || 'default'
}

onMounted(() => {
  loadRecons()
  loadPayments()
})
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.muted { color: #999; }
.small { font-size: 12px; }
.diff-amt { color: #cf1322; font-weight: 600; margin-left: 6px; }
.profit { color: #237804; }
</style>
