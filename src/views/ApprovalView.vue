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
            <a-radio-button value="config">流程配置</a-radio-button>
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
            <template v-if="viewMode === 'config'">
              <a-tag :color="bizColor(record.bizType)">{{ record.bizType }}</a-tag>
              <span>{{ record.bizName }}</span>
            </template>
            <template v-else>
              <a-tag :color="bizColor(record.bizType)">{{ bizLabel(record.bizType) }}</a-tag>
              <span class="biz-no">{{ record.bizNo || record.bizId.slice(0, 18) }}</span>
            </template>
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

    <!-- ===== 流程配置（页面配置化） ===== -->
    <a-card v-if="viewMode === 'config'" :bordered="false" class="config-card">
      <div class="config-header">
        <h3 class="config-title">审批流程配置</h3>
        <p class="config-tip">不同业务独立配置审批链（金额分档 + 节点角色）与审批号前缀 · 保存即时生效，无需重启</p>
        <a-button v-permission="'approval:ticket:act'" type="primary" size="small" @click="openConfigCreate">
          <template #icon><PlusOutlined /></template>新增业务配置
        </a-button>
      </div>

      <a-table :columns="configColumns" :data-source="flowConfigs" :loading="configLoading"
               row-key="configId" :pagination="false" size="middle">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'enabled'">
            <a-switch :checked="record.enabled" @change="(v: any) => toggleConfig(record, v)" />
          </template>
          <template v-else-if="column.key === 'tiers'">
            <div v-for="(t, i) in record.tiers" :key="i" class="tier-row">
              <span class="tier-label">{{ i === record.tiers.length - 1 ? `> ${(record.tiers[i-1]?.maxAmount ?? 0).toLocaleString()}` : `≤ ${t.maxAmount.toLocaleString()}` }}</span>
              <template v-if="t.chain.length === 0">
                <a-tag color="green">免审</a-tag>
              </template>
              <template v-else>
                <a-tag v-for="(role, j) in t.chain" :key="j" color="blue" class="tier-role">
                  {{ roleLabel(role) }}<span v-if="j < t.chain.length - 1" class="tier-arrow">→</span>
                </a-tag>
              </template>
            </div>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-permission="'approval:ticket:act'" type="link" size="small" @click="openConfigEdit(record)">编辑</a-button>
          </template>
        </template>
      </a-table>

      <!-- 配置编辑弹窗 -->
      <a-modal v-model:open="configEditOpen" :title="configForm.bizType ? `编辑「${configForm.bizName}」审批流` : '新增业务审批流'"
               @ok="submitConfig" :confirm-loading="configSubmitting" width="640px" destroy-on-close>
        <a-form layout="vertical">
          <div class="config-form-row">
            <a-form-item label="业务类型（唯一标识）" required style="width: 200px">
              <a-input v-model:value="configForm.bizType" :disabled="!!editingConfigId" placeholder="如 PO / PAYMENT" />
            </a-form-item>
            <a-form-item label="业务名" required style="width: 180px">
              <a-input v-model:value="configForm.bizName" placeholder="如：采购单" />
            </a-form-item>
            <a-form-item label="审批号前缀" style="width: 150px">
              <a-input v-model:value="configForm.ticketPrefix" placeholder="APPR-PO" />
            </a-form-item>
          </div>

          <a-form-item label="档位规则（金额上限 → 审批链；最后一档为兜底）" required>
            <div v-for="(tier, i) in configForm.tiers" :key="i" class="tier-edit-row">
              <span class="tier-seq">{{ i + 1 }}</span>
              <a-input-number v-model:value="tier.maxAmount" :min="1" style="width: 150px"
                              :disabled="i === configForm.tiers.length - 1"
                              :placeholder="i === configForm.tiers.length - 1 ? '兜底(∞)' : '金额上限'" />
              <span class="tier-sep">→</span>
              <a-select v-model:value="tier.chain" mode="multiple" style="flex: 1"
                        placeholder="审批链（顺序即层级，空=免审）" :options="roleOptions" />
              <a-button type="link" danger size="small" :disabled="configForm.tiers.length <= 1"
                        @click="configForm.tiers.splice(i, 1)">删</a-button>
            </div>
            <a-button type="dashed" block size="small" @click="addTier">
              <template #icon><PlusOutlined /></template>加一档
            </a-button>
            <p class="tier-tip">角色：manager=主管 · director=总监 · finance=财务 · planner=计划主管（需在 iam 建同名角色并挂给人）</p>
          </a-form-item>

          <a-form-item label="备注"><a-input v-model:value="configForm.remark" /></a-form-item>
        </a-form>
      </a-modal>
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
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { myPending, listApproval, actApproval, listFlowConfigs, saveFlowConfig } from '@/api/approval'
import type { FlowConfigView } from '@/api/approval'
import type { TicketView } from '@/api/approval'

const configColumns = [
  { title: '业务', key: 'biz', width: 170 },
  { title: '审批号前缀', dataIndex: 'ticketPrefix', width: 110 },
  { title: '档位规则（金额 → 审批链）', key: 'tiers' },
  { title: '启用', key: 'enabled', width: 70 },
  { title: '备注', dataIndex: 'remark', ellipsis: true, width: 150 },
  { title: '操作', key: 'action', width: 70 }
]

const roleOptions = [
  { value: 'manager', label: '主管' },
  { value: 'director', label: '总监' },
  { value: 'finance', label: '财务' },
  { value: 'planner', label: '计划主管' }
]

const columns = [
  { title: '业务', key: 'biz', width: 220 },
  { title: '金额', key: 'amount', width: 130 },
  { title: '摘要', dataIndex: 'summary', ellipsis: true },
  { title: '状态', key: 'status', width: 100 },
  { title: '审批链', key: 'chain', width: 240 },
  { title: '操作', key: 'action', width: 170 }
]

const viewMode = ref<'pending' | 'all' | 'config'>('pending')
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
  if (viewMode.value === 'config') {
    loadFlowConfigs()
  } else {
    load()
  }
}

// ===== 流程配置 =====
const flowConfigs = ref<FlowConfigView[]>([])
const configLoading = ref(false)
const configSubmitting = ref(false)
const configEditOpen = ref(false)
const editingConfigId = ref<string | null>(null)
const configForm = reactive<{
  bizType: string
  bizName: string
  ticketPrefix: string
  enabled: boolean
  remark: string
  tiers: { maxAmount: number; chain: string[] }[]
}>({
  bizType: '', bizName: '', ticketPrefix: 'APPR', enabled: true, remark: '',
  tiers: [{ maxAmount: 10000, chain: ['manager'] }]
})

async function loadFlowConfigs() {
  configLoading.value = true
  try {
    flowConfigs.value = await listFlowConfigs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载配置失败')
  } finally {
    configLoading.value = false
  }
}

function openConfigCreate() {
  editingConfigId.value = null
  Object.assign(configForm, {
    bizType: '', bizName: '', ticketPrefix: 'APPR', enabled: true, remark: '',
    tiers: [{ maxAmount: 10000, chain: ['manager'] }]
  })
  configEditOpen.value = true
}

function openConfigEdit(record: FlowConfigView) {
  editingConfigId.value = record.configId
  Object.assign(configForm, {
    bizType: record.bizType,
    bizName: record.bizName,
    ticketPrefix: record.ticketPrefix,
    enabled: record.enabled,
    remark: record.remark,
    tiers: record.tiers.map(t => ({ maxAmount: t.maxAmount, chain: [...t.chain] }))
  })
  configEditOpen.value = true
}

function addTier() {
  configForm.tiers.push({ maxAmount: 999999999, chain: ['manager'] })
}

async function submitConfig() {
  if (!configForm.bizType.trim() || !configForm.bizName.trim()) {
    message.warning('业务类型与名称必填')
    return
  }
  configSubmitting.value = true
  try {
    await saveFlowConfig({
      bizType: configForm.bizType.trim().toUpperCase(),
      bizName: configForm.bizName.trim(),
      ticketPrefix: configForm.ticketPrefix.trim() || 'APPR',
      enabled: configForm.enabled,
      remark: configForm.remark || undefined,
      tiers: configForm.tiers
    })
    message.success('配置已保存，即时生效（新提交的审批单走新链）')
    configEditOpen.value = false
    await loadFlowConfigs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    configSubmitting.value = false
  }
}

async function toggleConfig(record: FlowConfigView, enabled: boolean) {
  try {
    await saveFlowConfig({
      bizType: record.bizType,
      bizName: record.bizName,
      ticketPrefix: record.ticketPrefix,
      enabled,
      remark: record.remark || undefined,
      tiers: record.tiers
    })
    record.enabled = enabled
    message.success(enabled ? '已启用（回落 yml 默认配置→DB 配置）' : '已停用（回落 yml 默认配置）')
  } catch (e: any) {
    message.error(e?.message || '操作失败')
  }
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
  .config-card { margin-top: 0; }
.config-header { display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.config-title { margin: 0; font-size: 15px; font-weight: 600; }
.config-tip { margin: 0; color: #999; font-size: 12px; flex: 1; }
.tier-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; flex-wrap: wrap; }
.tier-label { font-family: monospace; color: #666; font-size: 12px; min-width: 80px; }
.tier-role { position: relative; }
.tier-arrow { position: absolute; right: -12px; top: 1px; color: #999; }
.tier-edit-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.tier-seq { width: 20px; color: #999; }
.tier-sep { color: #999; }
.tier-tip { color: #999; font-size: 12px; margin: 8px 0 0; }
.config-form-row { display: flex; gap: 12px; flex-wrap: wrap; }
</style>
