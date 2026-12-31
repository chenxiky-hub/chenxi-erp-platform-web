<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">审计中心</h2>
          <p class="subtitle">跨域只读视图（访问即留痕）· append-only 访问日志 · 受控导出（审批+水印）</p>
        </div>
      </div>

      <a-tabs v-model:activeKey="activeTab">
        <!-- ===== 只读视图 ===== -->
        <a-tab-pane key="view" tab="只读视图">
          <div class="search-bar">
            <a-select v-model:value="viewDomain" placeholder="选择业务域" style="width: 140px">
              <a-select-option v-for="d in domains" :key="d" :value="d">{{ domainLabel(d) }}</a-select-option>
            </a-select>
            <a-input v-model:value="purpose" placeholder="访问用途（留痕强制填写）" style="width: 240px" />
            <a-button v-permission="'audit:view:read'" type="primary" size="small" @click="readView">读取视图</a-button>
          </div>
          <a-alert v-if="viewResult" :type="viewResult.state === 'OK' ? 'success' : 'warning'"
            :message="`${domainLabel(viewResult.domain)} · ${viewResult.state} · 共 ${viewResult.total} 条（本次访问已留痕）`" show-icon style="margin-bottom: 12px" />
          <a-table v-if="viewResult" :columns="viewColumns" :data-source="viewResult.rows || []" row-key="key"
            :pagination="false" size="small" :scroll="{ x: 900 }" />
        </a-tab-pane>

        <!-- ===== 访问留痕 ===== -->
        <a-tab-pane key="logs" tab="访问留痕（append-only）">
          <div class="search-bar">
            <a-select v-model:value="logQuery.domain" placeholder="域" style="width: 130px" allow-clear @change="loadLogs">
              <a-select-option v-for="d in domains" :key="d" :value="d">{{ domainLabel(d) }}</a-select-option>
            </a-select>
            <a-select v-model:value="logQuery.action" placeholder="动作" style="width: 130px" allow-clear @change="loadLogs">
              <a-select-option value="READ_VIEW">读取视图</a-select-option>
              <a-select-option value="EXPORT">导出</a-select-option>
            </a-select>
          </div>
          <a-table :columns="logColumns" :data-source="logs" :loading="logLoading" row-key="logId"
            :pagination="{ pageSize: 10, total: logTotal, onChange: (p: number) => { logQuery.pageNum = p; loadLogs() } }" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <a-tag :color="record.action === 'EXPORT' ? 'orange' : 'blue'">{{ record.action }}</a-tag>
              </template>
              <template v-else-if="column.key === 'domain'">
                <a-tag>{{ domainLabel(record.domain) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'time'">
                <span class="muted small">{{ (record.occurredAt || '').replace('T', ' ').slice(0, 19) }}</span>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ===== 受控导出 ===== -->
        <a-tab-pane key="export" tab="受控导出">
          <div class="search-bar">
            <a-select v-model:value="exportQuery.status" placeholder="状态" style="width: 120px" allow-clear @change="loadExports">
              <a-select-option v-for="s in exportStatuses" :key="s" :value="s">{{ exportStatusLabel(s) }}</a-select-option>
            </a-select>
            <a-button v-permission="'audit:export:add'" type="primary" size="small" @click="exportOpen = true">申请导出</a-button>
          </div>
          <a-table :columns="exportColumns" :data-source="exports" :loading="exportLoading" row-key="exportId"
            :pagination="{ pageSize: 10, total: exportTotal, onChange: (p: number) => { exportQuery.pageNum = p; loadExports() } }" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'exportNo'">
                <code class="kv">{{ record.exportNo }}</code>
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="exportStatusColor(record.status)">{{ exportStatusLabel(record.status) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space size="small">
                  <a-button v-if="record.status === 'PENDING'" v-permission="'audit:export:approve'"
                    type="link" size="small" @click="doApprove(record, true)">通过</a-button>
                  <a-button v-if="record.status === 'PENDING'" v-permission="'audit:export:approve'"
                    type="link" size="small" danger @click="doApprove(record, false)">驳回</a-button>
                  <a-button v-if="record.status === 'APPROVED'" v-permission="'audit:export:execute'"
                    type="link" size="small" @click="doExecute(record)">执行</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 申请导出 -->
    <a-modal v-model:open="exportOpen" title="申请受控导出" @ok="submitExport" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="业务域" required>
          <a-select v-model:value="exportForm.domain">
            <a-select-option v-for="d in domains" :key="d" :value="d">{{ domainLabel(d) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="导出范围" required><a-input v-model:value="exportForm.entityScope" placeholder="如 2026-12 EBAY 全部订单" /></a-form-item>
        <a-form-item label="导出事由" required><a-input v-model:value="exportForm.reason" placeholder="如 年度审计" /></a-form-item>
        <a-alert type="info" show-icon message="审批通过才可执行；执行带水印（导出者+时间戳）并写 EXPORT 留痕" />
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  auditReadView, listAuditLogs, listAuditExports, createAuditExport, approveAuditExport, executeAuditExport
} from '@/api/domains'

const domains = ['inventory', 'planning', 'order', 'fulfillment', 'logistics', 'finance']
const exportStatuses = ['PENDING', 'APPROVED', 'EXECUTED', 'REJECTED']
const activeTab = ref('view')

// ===== 只读视图 =====
const viewDomain = ref('order')
const purpose = ref('')
const viewResult = ref<any>(null)
const viewColumns = ref<any[]>([])

async function readView() {
  if (!purpose.value.trim()) { message.warning('请填写访问用途（留痕强制）'); return }
  try {
    viewResult.value = await auditReadView(viewDomain.value, purpose.value.trim())
    const rows = viewResult.value.rows || []
    if (rows.length > 0) {
      viewColumns.value = Object.keys(rows[0]).map(k => ({
        title: k, dataIndex: k, key: k, ellipsis: true, width: 140
      }))
    } else {
      viewColumns.value = []
    }
    message.success('已读取（本次访问已写入留痕）')
  } catch (e: any) { message.error(e?.message || '读取失败') }
}

// ===== 留痕 =====
const logColumns = [
  { title: '访问者', dataIndex: 'identityId', width: 130, ellipsis: true },
  { title: '动作', key: 'action', width: 100 },
  { title: '域', key: 'domain', width: 100 },
  { title: '用途', dataIndex: 'purpose', ellipsis: true },
  { title: '行数', dataIndex: 'resultCount', width: 70 },
  { title: '时间', key: 'time', width: 160 }
]
const logs = ref<any[]>([])
const logTotal = ref(0)
const logLoading = ref(false)
const logQuery = reactive({ pageNum: 1, domain: undefined as string | undefined, action: undefined as string | undefined })

async function loadLogs() {
  logLoading.value = true
  try {
    const params: Record<string, any> = { pageNum: logQuery.pageNum, pageSize: 10 }
    if (logQuery.domain) params.domain = logQuery.domain
    if (logQuery.action) params.action = logQuery.action
    const r = await listAuditLogs(params)
    logs.value = r.rows
    logTotal.value = r.total
  } catch (e: any) { message.error(e?.message || '加载失败') } finally { logLoading.value = false }
}

// ===== 导出 =====
const exportColumns = [
  { title: '导出单号', key: 'exportNo', width: 150 },
  { title: '域', dataIndex: 'domain', width: 90 },
  { title: '范围', dataIndex: 'entityScope', ellipsis: true },
  { title: '事由', dataIndex: 'reason', ellipsis: true },
  { title: '状态', key: 'status', width: 90 },
  { title: '行数', dataIndex: 'rowCount', width: 70 },
  { title: '操作', key: 'action', width: 150 }
]
const exports = ref<any[]>([])
const exportTotal = ref(0)
const exportLoading = ref(false)
const exportQuery = reactive({ pageNum: 1, status: undefined as string | undefined })

async function loadExports() {
  exportLoading.value = true
  try {
    const params: Record<string, any> = { pageNum: exportQuery.pageNum, pageSize: 10 }
    if (exportQuery.status) params.status = exportQuery.status
    const r = await listAuditExports(params)
    exports.value = r.rows
    exportTotal.value = r.total
  } catch (e: any) { message.error(e?.message || '加载失败') } finally { exportLoading.value = false }
}

const exportOpen = ref(false)
const exportForm = reactive({ domain: 'order', entityScope: '', reason: '' })
const submitting = ref(false)

async function submitExport() {
  if (!exportForm.entityScope.trim() || !exportForm.reason.trim()) {
    message.warning('请填写导出范围与事由')
    return
  }
  submitting.value = true
  try {
    await createAuditExport({ ...exportForm })
    message.success('导出申请已提交（PENDING 待审批）')
    exportOpen.value = false
    activeTab.value = 'export'
    await loadExports()
  } catch (e: any) { message.error(e?.message || '申请失败') } finally { submitting.value = false }
}

async function doApprove(record: any, approved: boolean) {
  try {
    await approveAuditExport(record.exportId, approved)
    message.success(approved ? '已通过' : '已驳回')
    await loadExports()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

async function doExecute(record: any) {
  try {
    const r = await executeAuditExport(record.exportId)
    message.success(`已执行（${r.rowCount} 行，水印 ${r.watermark}）`)
    await loadExports()
    await loadLogs()
  } catch (e: any) { message.error(e?.message || '执行失败') }
}

function domainLabel(d: string) {
  const m: Record<string, string> = { inventory: '库存', planning: '计划', order: '订单', fulfillment: '履约', logistics: '物流', finance: '财务' }
  return m[d] || d
}
function exportStatusLabel(s: string) {
  const m: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', EXECUTED: '已执行', REJECTED: '已驳回' }
  return m[s] || s
}
function exportStatusColor(s: string) {
  const m: Record<string, string> = { PENDING: 'default', APPROVED: 'blue', EXECUTED: 'green', REJECTED: 'error' }
  return m[s] || 'default'
}

onMounted(() => {
  loadLogs()
  loadExports()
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
</style>
