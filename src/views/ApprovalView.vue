<template>
  <div class="approval-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">审批中心</h2>
          <p class="subtitle">公共审批流 · 金额分档路由 · 多级审批链 · 采购/计划/财务/Agent HITL 共用</p>
        </div>
        <a-space wrap>
          <a-radio-group v-model:value="viewMode" button-style="solid" @change="onViewChange">
            <a-radio-button value="pending">我的待办</a-radio-button>
            <a-radio-button value="all">全部审批</a-radio-button>
          </a-radio-group>
          <a-button @click="load" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
        </a-space>
      </div>

      <div class="search-bar" v-if="viewMode === 'all'">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 120px" allow-clear @change="onSearch">
          <a-select-option value="PENDING">待审批</a-select-option>
          <a-select-option value="APPROVED">已通过</a-select-option>
          <a-select-option value="REJECTED">已驳回</a-select-option>
          <a-select-option value="CANCELLED">已撤回</a-select-option>
        </a-select>
        <a-select v-model:value="query.bizType" placeholder="业务类型" style="width: 150px" allow-clear @change="onSearch">
          <a-select-option value="PO">采购单</a-select-option>
          <a-select-option value="REQUISITION">备货需求</a-select-option>
          <a-select-option value="PAYMENT">付款</a-select-option>
          <a-select-option value="AGENT_ACTION">Agent 操作</a-select-option>
        </a-select>
        <span class="total-hint">共 {{ total }} 单</span>
      </div>
      <div v-else class="search-bar">
        <span class="total-hint">
          我的角色：<a-tag v-for="r in myRoles" :key="r" color="blue">{{ r }}</a-tag>
          <span v-if="myRoles.length === 0" class="muted">（无角色，暂无待办权限）</span>
        </span>
      </div>

      <a-table
        :columns="columns"
        :data-source="tickets"
        :loading="loading"
        row-key="ticketId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; load() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'biz'">
            <a-tag :color="bizColor(record.bizType)">{{ bizLabel(record.bizType) }}</a-tag>
            <span class="biz-no">{{ record.bizNo || record.bizId.slice(0, 18) }}</span>
          </template>
          <template v-else-if="column.key === 'amount'">
            <span class="amount">{{ record.currency }} {{ record.amount }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-badge :status="statusBadge(record.status)" :text="statusLabel(record.status)" />
          </template>
          <template v-else-if="column.key === 'chain'">
            <a-steps :current="record.nodeIndex" size="small" class="chain-steps">
              <a-step v-for="n in record.nodes" :key="n.seq" :title="roleLabel(n.requiredRole)"
                      :status="n.action === 'REJECT' ? 'error' : (n.action === 'APPROVE' ? 'finish' : 'wait')" />
            </a-steps>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space v-if="record.status === 'PENDING'">
              <a-button v-if="viewMode === 'pending'" v-permission="'approval:ticket:act'"
                type="primary" size="small" @click="openAct(record, true)">通过</a-button>
              <a-button v-if="viewMode === 'pending'" v-permission="'approval:ticket:act'"
                danger size="small" @click="openAct(record, false)">驳回</a-button>
              <a-button v-else type="link" size="small" @click="openDetail(record)">详情</a-button>
            </a-space>
            <a-button v-else type="link" size="small" @click="openDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 审批操作弹窗 -->
    <a-modal v-model:open="actOpen" :title="actApprove ? '审批通过' : '驳回'" @ok="submitAct"
             :confirm-loading="submitting" destroy-on-close>
      <p class="act-tip">{{ actTarget ? `${bizLabel(actTarget.bizType)} ${actTarget.bizNo} · 金额 ${actTarget.currency} ${actTarget.amount}` : '' }}</p>
      <a-form layout="vertical">
        <a-form-item :label="actApprove ? '审批意见（选填）' : '驳回原因（必填）'">
          <a-textarea v-model:value="actComment" :rows="3"
                      :placeholder="actApprove ? '同意' : '请填写驳回原因'" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 详情抽屉 -->
    <a-drawer v-model:open="detailOpen" :title="`审批单 ${detailTicket?.bizNo || ''}`" width="560" destroy-on-close>
      <template v-if="detailTicket">
        <a-descriptions title="基本信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="状态">
            <a-badge :status="statusBadge(detailTicket.status)" :text="statusLabel(detailTicket.status)" />
          </a-descriptions-item>
          <a-descriptions-item label="金额">{{ detailTicket.currency }} {{ detailTicket.amount }}</a-descriptions-item>
          <a-descriptions-item label="业务">
            <a-tag :color="bizColor(detailTicket.bizType)">{{ bizLabel(detailTicket.bizType) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="业务单号">{{ detailTicket.bizNo || detailTicket.bizId }}</a-descriptions-item>
          <a-descriptions-item label="摘要" :span="2">{{ detailTicket.summary || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">审批链</h4>
          <a-timeline>
            <a-timeline-item v-for="n in detailTicket.nodes" :key="n.seq"
                             :color="n.action === 'REJECT' ? 'red' : (n.action === 'APPROVE' ? 'green' : 'blue')">
              <p class="node-role">{{ roleLabel(n.requiredRole) }}（第 {{ n.seq + 1 }} 级）</p>
              <p v-if="n.action" class="node-info">
                {{ n.action === 'APPROVE' ? '通过' : '驳回' }} by {{ n.approverId.slice(0, 20) }}
                <span v-if="n.comment">：{{ n.comment }}</span>
              </p>
              <p v-else-if="n.seq === detailTicket.nodeIndex" class="node-info pending">
                待审批（当前节点）
              </p>
            </a-timeline-item>
          </a-timeline>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { ReloadOutlined } from '@ant-design/icons-vue'
import { myPending, listApproval, actApproval } from '@/api/approval'
import type { TicketView } from '@/api/approval'

const columns = [
  { title: '业务', key: 'biz', width: 220 },
  { title: '金额', key: 'amount', width: 130 },
  { title: '摘要', dataIndex: 'summary', ellipsis: true },
  { title: '状态', key: 'status', width: 100 },
  { title: '审批链', key: 'chain', width: 240 },
  { title: '操作', key: 'action', width: 170 }
]

const viewMode = ref<'pending' | 'all'>('pending')
const tickets = ref<TicketView[]>([])
const myRoles = ref<string[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)

const query = reactive({
  pageNum: 1, pageSize: 20,
  status: undefined as string | undefined,
  bizType: undefined as string | undefined
})

async function load() {
  loading.value = true
  try {
    if (viewMode.value === 'pending') {
      const r = await myPending({ pageNum: query.pageNum, pageSize: query.pageSize })
      tickets.value = r.rows
      myRoles.value = r.myRoles || []
      total.value = r.total
    } else {
      const params: Record<string, any> = { pageNum: query.pageNum, pageSize: query.pageSize }
      if (query.status) params.status = query.status
      if (query.bizType) params.bizType = query.bizType
      const r = await listApproval(params)
      tickets.value = r.rows
      total.value = r.total
    }
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onViewChange() {
  query.pageNum = 1
  load()
}

function onSearch() {
  query.pageNum = 1
  load()
}

// ===== 审批操作 =====
const actOpen = ref(false)
const actApprove = ref(true)
const actTarget = ref<TicketView | null>(null)
const actComment = ref('')

function openAct(ticket: TicketView, approve: boolean) {
  actTarget.value = ticket
  actApprove.value = approve
  actComment.value = ''
  actOpen.value = true
}

async function submitAct() {
  if (!actApprove.value && !actComment.value.trim()) {
    message.warning('驳回必须填写原因')
    return
  }
  submitting.value = true
  try {
    await actApproval(actTarget.value!.ticketId, actApprove.value, actComment.value.trim() || undefined)
    message.success(actApprove.value ? '已通过' : '已驳回')
    actOpen.value = false
    await load()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// ===== 详情 =====
const detailOpen = ref(false)
const detailTicket = ref<TicketView | null>(null)

function openDetail(ticket: TicketView) {
  detailTicket.value = ticket
  detailOpen.value = true
}

// ===== 展示辅助 =====
function bizLabel(t: string) {
  const map: Record<string, string> = {
    PO: '采购单', REQUISITION: '备货需求', PAYMENT: '付款', AGENT_ACTION: 'Agent 操作'
  }
  return map[t] || t
}

function bizColor(t: string) {
  const map: Record<string, string> = {
    PO: 'blue', REQUISITION: 'purple', PAYMENT: 'gold', AGENT_ACTION: 'magenta'
  }
  return map[t] || 'default'
}

function statusLabel(s: string) {
  const map: Record<string, string> = {
    PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回', CANCELLED: '已撤回'
  }
  return map[s] || s
}

function statusBadge(s: string) {
  const map: Record<string, string> = {
    PENDING: 'processing', APPROVED: 'success', REJECTED: 'error', CANCELLED: 'default'
  }
  return map[s] || 'default'
}

function roleLabel(r: string) {
  const map: Record<string, string> = {
    manager: '主管', director: '总监', finance: '财务'
  }
  return map[r] || r
}

onMounted(load)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.biz-no { font-family: monospace; margin-left: 6px; font-size: 12px; }
.amount { font-family: monospace; }
.chain-steps { margin-top: 4px; }
.muted { color: #ccc; font-size: 12px; }
.act-tip { color: #666; font-size: 13px; margin-bottom: 12px; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 12px; font-size: 14px; font-weight: 600; }
.node-role { margin: 0; font-weight: 500; }
.node-info { margin: 4px 0 0; color: #666; font-size: 12px; }
.node-info.pending { color: #1890ff; }
</style>
