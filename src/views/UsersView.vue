<template>
  <div class="users-page">
    <a-card :bordered="false" class="users-card">
      <div class="toolbar">
        <div>
          <h2 class="title">用户管理</h2>
          <p class="subtitle">统一身份主数据 · 一人一行，多种登录方式聚合展示</p>
        </div>
        <a-space wrap>
          <a-button @click="handleSync('feishu')" :loading="syncing === 'feishu'">
            <template #icon><SyncOutlined /></template>同步飞书
          </a-button>
          <a-button @click="handleSync('dingtalk')" :loading="syncing === 'dingtalk'">
            <template #icon><SyncOutlined /></template>同步钉钉
          </a-button>
          <a-button @click="loadUsers" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'system:user:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>新建用户
          </a-button>
        </a-space>
      </div>

      <!-- 搜索区 -->
      <div class="search-bar">
        <a-input-search
          v-model:value="query.keyword"
          placeholder="搜索姓名 / 手机号 / 账号"
          style="width: 260px"
          allow-clear
          @search="onSearch"
        />
        <a-select v-model:value="query.status" placeholder="状态" style="width: 120px" allow-clear @change="onSearch">
          <a-select-option value="ACTIVE">启用</a-select-option>
          <a-select-option value="DISABLED">停用</a-select-option>
        </a-select>
        <a-select v-model:value="query.idType" placeholder="主体类型" style="width: 150px" allow-clear @change="onSearch">
          <a-select-option value="EMPLOYEE">内部员工</a-select-option>
          <a-select-option value="PARTNER">供应商</a-select-option>
          <a-select-option value="AUDITOR">审计方</a-select-option>
          <a-select-option value="SERVICE">系统服务</a-select-option>
        </a-select>
        <span class="total-hint">共 {{ total }} 人</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="users"
        :loading="loading"
        row-key="identityId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadUsers() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <a class="name-cell" @click="openDetail(record)">{{ record.name }}</a>
          </template>
          <template v-else-if="column.key === 'loginMethods'">
            <a-space :size="4" wrap>
              <a-tag v-for="m in record.loginMethods" :key="m.channel" :color="channelColor(m.channel)">
                {{ channelLabel(m.channel) }}
              </a-tag>
              <a-tag v-if="record.loginMethods.length === 0" color="default">无</a-tag>
            </a-space>
          </template>
          <template v-else-if="column.key === 'roles'">
            <a-tag v-for="r in record.roles" :key="r" color="blue">{{ r }}</a-tag>
            <span v-if="record.roles.length === 0" class="muted">未分配</span>
          </template>
          <template v-else-if="column.key === 'idType'">
            <a-tag :color="idTypeColor(record.idType)">{{ idTypeLabel(record.idType) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="statusLabel(record.status)" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
              <a-button v-permission="'system:user:edit'" type="link" size="small" @click="openEdit(record)">编辑</a-button>
              <a-button v-permission="'system:user:edit'" type="link" size="small" :disabled="!record.hasPassword" @click="openPassword(record)">改密</a-button>
              <a-popconfirm
                v-if="record.status === 'ACTIVE'"
                title="确认停用该用户？停用后其 token 立即失效。"
                @confirm="toggleStatus(record, 'disable')"
              >
                <a-button v-permission="'system:user:edit'" type="link" size="small" danger>停用</a-button>
              </a-popconfirm>
              <a-popconfirm v-else title="确认启用该用户？" @confirm="toggleStatus(record, 'enable')">
                <a-button v-permission="'system:user:edit'" type="link" size="small">启用</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 用户详情抽屉：一个自然人的全部主数据 -->
    <a-drawer v-model:open="detailOpen" :title="detailUser?.name || '用户详情'" width="560" destroy-on-close>
      <template v-if="detailUser">
        <a-descriptions title="基础信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="姓名">{{ detailUser.name }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-badge :status="detailUser.status === 'ACTIVE' ? 'success' : 'default'" :text="statusLabel(detailUser.status)" />
          </a-descriptions-item>
          <a-descriptions-item label="手机号">{{ detailUser.mobile || '—' }}</a-descriptions-item>
          <a-descriptions-item label="主体类型">{{ idTypeLabel(detailUser.idType) }}</a-descriptions-item>
          <a-descriptions-item label="组织 ID">{{ detailUser.orgId || '—' }}</a-descriptions-item>
          <a-descriptions-item label="部门 ID">{{ detailUser.deptId || '—' }}</a-descriptions-item>
          <a-descriptions-item label="身份 ID" :span="2"><code>{{ detailUser.identityId }}</code></a-descriptions-item>
        </a-descriptions>

        <a-descriptions title="登录方式" :column="1" size="small" bordered class="detail-section">
          <a-descriptions-item v-for="m in (detailUser.loginMethods || [])" :key="m.channel">
            <a-space>
              <a-tag :color="channelColor(m.channel)">{{ channelLabel(m.channel) }}</a-tag>
              <code class="binding-id">{{ m.externalId }}</code>
            </a-space>
          </a-descriptions-item>
          <a-descriptions-item v-if="(detailUser.loginMethods || []).length === 0">
            <span class="muted">暂无登录方式</span>
          </a-descriptions-item>
          <a-descriptions-item label="密码账号">
            <a-tag v-if="detailUser.hasPassword" color="orange">已设置</a-tag>
            <a-tag v-else>未设置</a-tag>
          </a-descriptions-item>
        </a-descriptions>

        <a-descriptions title="角色" :column="1" size="small" bordered class="detail-section">
          <a-descriptions-item>
            <a-space wrap>
              <a-tag v-for="r in (detailUser.roles || [])" :key="r" color="blue">{{ r }}</a-tag>
              <span v-if="(detailUser.roles || []).length === 0" class="muted">未分配角色</span>
            </a-space>
          </a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">最近登录记录</h4>
          <a-table
            v-if="detailUser.recentLogins?.length"
            :columns="loginColumns"
            :data-source="detailUser.recentLogins"
            :pagination="false"
            size="small"
            row-key="logId"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'loginType'">
                <a-tag :color="channelColor(loginChannelOf(record.loginType))">{{ loginTypeLabel(record.loginType) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'success'">
                <a-badge :status="record.success ? 'success' : 'error'" :text="record.success ? '成功' : '失败'" />
              </template>
              <template v-else-if="column.key === 'loginAt'">
                {{ formatTime(record.loginAt) }}
              </template>
            </template>
          </a-table>
          <a-empty v-else description="暂无登录记录" :image-style="{ height: '40px' }" />
        </div>
      </template>
    </a-drawer>

    <!-- 新建 / 编辑 -->
    <a-modal
      v-model:open="editOpen"
      :title="editing ? '编辑用户' : '新建用户'"
      @ok="submitEdit"
      :confirm-loading="submitting"
      destroy-on-close
    >
      <a-form layout="vertical" :model="editForm">
        <a-form-item label="姓名"><a-input v-model:value="editForm.name" placeholder="请输入姓名" /></a-form-item>
        <template v-if="!editing">
          <a-form-item label="账号"><a-input v-model:value="editForm.username" placeholder="登录账号（全局唯一）" /></a-form-item>
          <a-form-item label="初始密码"><a-input-password v-model:value="editForm.password" placeholder="至少 6 位" /></a-form-item>
          <a-form-item label="手机号"><a-input v-model:value="editForm.mobile" placeholder="选填" :maxlength="11" /></a-form-item>
          <a-form-item label="主体类型">
            <a-select v-model:value="editForm.idType">
              <a-select-option value="EMPLOYEE">内部员工</a-select-option>
              <a-select-option value="PARTNER">供应商 / 关联方</a-select-option>
              <a-select-option value="AUDITOR">审计方</a-select-option>
              <a-select-option value="SERVICE">系统服务</a-select-option>
            </a-select>
          </a-form-item>
        </template>
        <a-form-item label="组织 ID"><a-input v-model:value="editForm.orgId" placeholder="选填" /></a-form-item>
        <a-form-item label="部门 ID"><a-input v-model:value="editForm.deptId" placeholder="选填" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 改密 -->
    <a-modal v-model:open="pwdOpen" title="修改密码" @ok="submitPassword" :confirm-loading="submitting" destroy-on-close>
      <p class="pwd-tip">修改后该用户此前的登录 token 将立即失效。</p>
      <a-form layout="vertical">
        <a-form-item label="新密码"><a-input-password v-model:value="newPassword" placeholder="至少 6 位" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons-vue'
import {
  listUsers, createUser, updateUser, changePassword, disableUser, enableUser, syncUsers, getUser
} from '@/api/iam'
import type { User, SyncResult, UserDetail } from '@/types/api'

type UserRow = User & {
  loginMethods: { channel: string; externalId: string }[]
  roles: string[]
  hasPassword: boolean
}

// 列表接口返回的行（后端保证三个增强字段必填，这里做类型收窄）
function asRow(u: User): UserRow {
  return { ...u, loginMethods: u.loginMethods || [], roles: u.roles || [], hasPassword: !!u.hasPassword }
}

const columns = [
  { title: '姓名', key: 'name', width: 130 },
  { title: '手机号', dataIndex: 'mobile', width: 130 },
  { title: '登录方式', key: 'loginMethods', width: 200 },
  { title: '角色', key: 'roles' },
  { title: '主体类型', key: 'idType', width: 100 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 280 }
]

const loginColumns = [
  { title: '方式', key: 'loginType', width: 90 },
  { title: '结果', key: 'success', width: 80 },
  { title: 'IP', dataIndex: 'ip', width: 130 },
  { title: '时间', key: 'loginAt' }
]

const users = ref<UserRow[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)
const syncing = ref<string | null>(null)
const syncResult = ref<SyncResult | null>(null)

const query = reactive({
  pageNum: 1,
  pageSize: 20,
  keyword: '',
  status: undefined as string | undefined,
  idType: undefined as string | undefined
})

// ===== 列表 =====
async function loadUsers() {
  loading.value = true
  try {
    const params: Record<string, any> = {
      pageNum: query.pageNum,
      pageSize: query.pageSize
    }
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    if (query.status) params.status = query.status
    if (query.idType) params.idType = query.idType
    const result = await listUsers(params)
    users.value = result.rows.map(asRow)
    total.value = result.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadUsers()
}

// ===== 详情 =====
const detailOpen = ref(false)
const detailUser = ref<UserDetail | null>(null)

async function openDetail(record: UserRow) {
  try {
    detailUser.value = await getUser(record.identityId)
    detailOpen.value = true
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载详情失败')
  }
}

// ===== 新建/编辑 =====
const editOpen = ref(false)
const editing = ref<UserRow | null>(null)
const editForm = reactive({
  name: '', username: '', password: '', mobile: '', orgId: '', deptId: '', idType: 'EMPLOYEE'
})

function openCreate() {
  editing.value = null
  Object.assign(editForm, { name: '', username: '', password: '', mobile: '', orgId: '', deptId: '', idType: 'EMPLOYEE' })
  editOpen.value = true
}

function openEdit(user: UserRow) {
  editing.value = user
  Object.assign(editForm, {
    name: user.name, username: '', password: '', mobile: user.mobile,
    orgId: user.orgId, deptId: user.deptId, idType: user.idType
  })
  editOpen.value = true
}

async function submitEdit() {
  submitting.value = true
  try {
    if (editing.value) {
      await updateUser(editing.value.identityId, {
        name: editForm.name, orgId: editForm.orgId, deptId: editForm.deptId
      })
      message.success('用户已更新')
    } else {
      if (!editForm.name.trim() || !editForm.username.trim() || editForm.password.length < 6) {
        message.warning('请填写完整（密码至少 6 位）')
        return
      }
      await createUser({
        name: editForm.name, username: editForm.username.trim(), password: editForm.password,
        mobile: editForm.mobile || undefined, idType: editForm.idType, orgId: editForm.orgId || undefined
      })
      message.success('用户已创建')
    }
    editOpen.value = false
    await loadUsers()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// ===== 改密 =====
const pwdOpen = ref(false)
const newPassword = ref('')
const pwdTarget = ref<UserRow | null>(null)

function openPassword(user: UserRow) {
  pwdTarget.value = user
  newPassword.value = ''
  pwdOpen.value = true
}

async function submitPassword() {
  if (newPassword.value.length < 6) {
    message.warning('密码至少 6 位')
    return
  }
  submitting.value = true
  try {
    await changePassword(pwdTarget.value!.identityId, newPassword.value)
    message.success('密码已修改，该用户旧登录态已失效')
    pwdOpen.value = false
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// ===== 状态 =====
async function toggleStatus(user: UserRow, action: 'disable' | 'enable') {
  try {
    if (action === 'disable') await disableUser(user.identityId)
    else await enableUser(user.identityId)
    message.success(action === 'disable' ? '已停用，其 token 已失效' : '已启用')
    await loadUsers()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  }
}

// ===== 通讯录同步 =====
async function handleSync(provider: 'feishu' | 'dingtalk') {
  syncing.value = provider
  try {
    const result = await syncUsers(provider)
    syncResult.value = result
    message.success(`同步完成：共 ${result.total} 人，新建 ${result.created}，更新 ${result.updated}，跳过 ${result.skipped}`)
    await loadUsers()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '同步失败')
  } finally {
    syncing.value = null
  }
}

// ===== 展示辅助 =====
function channelLabel(channel: string) {
  const map: Record<string, string> = {
    local: '密码账号', feishu: '飞书', dingtalk: '钉钉', wecom: '企业微信'
  }
  return map[channel] || channel
}

function channelColor(channel: string) {
  const map: Record<string, string> = {
    local: 'orange', feishu: 'green', dingtalk: 'blue', wecom: 'red'
  }
  return map[channel] || 'default'
}

function loginChannelOf(loginType: string) {
  const map: Record<string, string> = {
    PASSWORD: 'local', SMS: 'local', FEISHU: 'feishu', DINGTALK: 'dingtalk'
  }
  return map[loginType] || loginType.toLowerCase()
}

function loginTypeLabel(t: string) {
  const map: Record<string, string> = {
    PASSWORD: '账号密码', SMS: '短信验证码', FEISHU: '飞书', DINGTALK: '钉钉'
  }
  return map[t] || t
}

function idTypeLabel(t: string) {
  const map: Record<string, string> = {
    EMPLOYEE: '内部员工', PARTNER: '供应商', AUDITOR: '审计方', SERVICE: '系统服务'
  }
  return map[t] || t
}

function idTypeColor(t: string) {
  const map: Record<string, string> = {
    EMPLOYEE: 'blue', PARTNER: 'purple', AUDITOR: 'cyan', SERVICE: 'default'
  }
  return map[t] || 'default'
}

function statusLabel(s: string) {
  return s === 'ACTIVE' ? '启用' : s === 'DISABLED' ? '停用' : s
}

function formatTime(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}

onMounted(loadUsers)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.name-cell { font-weight: 500; }
.muted { color: #ccc; font-size: 12px; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.binding-id { background: #f5f5f5; padding: 1px 6px; border-radius: 3px; font-size: 12px; word-break: break-all; }
.pwd-tip { color: #999; font-size: 13px; }
</style>
