<template>
  <div class="logs-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">登录日志</h2>
          <p class="subtitle">每次登录尝试的完整留痕 · 成功/失败均记录 · 支持审计与异常排查</p>
        </div>
        <a-button @click="loadLogs" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.loginType" placeholder="登录方式" style="width: 140px" allow-clear @change="onSearch">
          <a-select-option value="PASSWORD">账号密码</a-select-option>
          <a-select-option value="SMS">短信验证码</a-select-option>
          <a-select-option value="FEISHU">飞书</a-select-option>
          <a-select-option value="DINGTALK">钉钉</a-select-option>
        </a-select>
        <a-select v-model:value="query.success" placeholder="结果" style="width: 110px" allow-clear @change="onSearch">
          <a-select-option :value="true">成功</a-select-option>
          <a-select-option :value="false">失败</a-select-option>
        </a-select>
        <a-input-search
          v-model:value="query.identityId"
          placeholder="按身份 ID 筛选"
          style="width: 300px"
          allow-clear
          @search="onSearch"
        />
        <span class="total-hint">共 {{ total }} 条</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="logs"
        :loading="loading"
        row-key="logId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadLogs() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'loginType'">
            <a-tag :color="typeColor(record.loginType)">{{ typeLabel(record.loginType) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'success'">
            <a-badge :status="record.success ? 'success' : 'error'" :text="record.success ? '成功' : '失败'" />
          </template>
          <template v-else-if="column.key === 'failReason'">
            <span class="fail-reason" :class="{ failed: !record.success }">{{ record.failReason || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'loginName'">
            <span class="login-name">{{ record.loginName || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'loginAt'">
            {{ formatTime(record.loginAt) }}
          </template>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { ReloadOutlined } from '@ant-design/icons-vue'
import { listLoginLogs } from '@/api/rbac'
import type { LoginLogRow } from '@/types/api'

const columns = [
  { title: '时间', key: 'loginAt', width: 170 },
  { title: '方式', key: 'loginType', width: 110 },
  { title: '账号', key: 'loginName', width: 160 },
  { title: '结果', key: 'success', width: 90 },
  { title: '失败原因', key: 'failReason' },
  { title: 'IP', dataIndex: 'ip', width: 140 }
]

const logs = ref<LoginLogRow[]>([])
const total = ref(0)
const loading = ref(false)

const query = reactive({
  pageNum: 1,
  pageSize: 20,
  loginType: undefined as string | undefined,
  success: undefined as boolean | undefined,
  identityId: ''
})

async function loadLogs() {
  loading.value = true
  try {
    const params: Record<string, any> = {
      pageNum: query.pageNum,
      pageSize: query.pageSize
    }
    if (query.loginType) params.loginType = query.loginType
    if (query.success !== undefined && query.success !== null) params.success = query.success
    if (query.identityId?.trim()) params.identityId = query.identityId.trim()
    const result = await listLoginLogs(params)
    logs.value = result.rows
    total.value = result.total
  } catch (e: any) {
    const msg = e?.response?.data?.message || '加载失败'
    message.error(msg)
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadLogs()
}

function typeLabel(t: string) {
  const map: Record<string, string> = {
    PASSWORD: '账号密码', SMS: '短信验证码', FEISHU: '飞书', DINGTALK: '钉钉'
  }
  return map[t] || t
}

function typeColor(t: string) {
  const map: Record<string, string> = {
    PASSWORD: 'orange', SMS: 'green', FEISHU: 'blue', DINGTALK: 'geekblue'
  }
  return map[t] || 'default'
}

function formatTime(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

onMounted(loadLogs)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.fail-reason.failed { color: #ff4d4f; }
.login-name { font-family: monospace; font-size: 12px; }
</style>
