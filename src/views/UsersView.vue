<template>
  <div class="users-page">
    <a-card :bordered="false" class="users-card">
      <div class="toolbar">
        <div>
          <h2 class="title">用户管理</h2>
          <p class="subtitle">统一身份主数据 · 账号密码凭证 · 登录方式绑定</p>
        </div>
        <a-space wrap>
          <a-button @click="handleSync('feishu')" :loading="syncing === 'feishu'">
            <template #icon><SyncOutlined /></template>同步飞书
          </a-button>
          <a-button @click="handleSync('dingtalk')" :loading="syncing === 'dingtalk'">
            <template #icon><SyncOutlined /></template>同步钉钉
          </a-button>
          <a-button @click="loadUsers" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button type="primary" @click="openCreate"><template #icon><PlusOutlined /></template>新建用户</a-button>
        </a-space>
      </div>

      <a-alert
        v-if="syncResult"
        class="sync-alert"
        type="info"
        show-icon
        closable
        @close="syncResult = null"
        :message="`${syncResult.provider === 'feishu' ? '飞书' : '钉钉'}通讯录同步完成（${syncResult.mode === 'real' ? '真实' : 'mock'} 模式）`"
      >
        <template #description>
          共 {{ syncResult.total }} 人 · 新建 {{ syncResult.created }} · 更新 {{ syncResult.updated }} · 跳过 {{ syncResult.skipped }}
          <span class="sync-note">按 unionId 幂等对齐，不覆盖已有授权与状态</span>
        </template>
      </a-alert>

      <a-table
        :columns="columns"
        :data-source="users"
        :loading="loading"
        row-key="identityId"
        :pagination="{ pageSize: 10, showSizeChanger: false }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <span class="name-cell">{{ record.name }}</span>
          </template>
          <template v-else-if="column.key === 'idType'">
            <a-tag :color="idTypeColor(record.idType)">{{ idTypeLabel(record.idType) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="statusLabel(record.status)" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openEdit(record)">编辑</a-button>
              <a-button type="link" size="small" @click="openPassword(record)">改密</a-button>
              <a-popconfirm
                v-if="record.status === 'ACTIVE'"
                title="确认停用该用户？停用后其 token 立即失效。"
                @confirm="toggleStatus(record, 'disable')"
              >
                <a-button type="link" size="small" danger>停用</a-button>
              </a-popconfirm>
              <a-popconfirm v-else title="确认启用该用户？" @confirm="toggleStatus(record, 'enable')">
                <a-button type="link" size="small">启用</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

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
  listUsers, createUser, updateUser, changePassword, disableUser, enableUser, syncUsers
} from '@/api/iam'
import type { User, SyncResult } from '@/types/api'

const columns = [
  { title: '姓名', key: 'name', dataIndex: 'name' },
  { title: '账号标识', key: 'mobile', dataIndex: 'mobile', ellipsis: true },
  { title: '主体类型', key: 'idType', dataIndex: 'idType', width: 130 },
  { title: '组织', key: 'orgId', dataIndex: 'orgId', ellipsis: true },
  { title: '状态', key: 'status', dataIndex: 'status', width: 110 },
  { title: '操作', key: 'action', width: 220 }
]

const users = ref<User[]>([])
const loading = ref(false)
const submitting = ref(false)
const editOpen = ref(false)
const pwdOpen = ref(false)
const editing = ref<User | null>(null)
const currentUser = ref<User | null>(null)
const newPassword = ref('')
const syncing = ref('')
const syncResult = ref<SyncResult | null>(null)

const editForm = reactive({
  name: '', username: '', password: '', mobile: '', orgId: '', deptId: '', idType: 'EMPLOYEE'
})

async function loadUsers() {
  loading.value = true
  try {
    users.value = await listUsers()
  } finally {
    loading.value = false
  }
}

async function handleSync(provider: 'feishu' | 'dingtalk') {
  syncing.value = provider
  try {
    const result = await syncUsers(provider)
    syncResult.value = result
    message.success(
      `同步完成：共 ${result.total} 人，新建 ${result.created}，更新 ${result.updated}，跳过 ${result.skipped}`
    )
    await loadUsers()
  } finally {
    syncing.value = ''
  }
}

function openCreate() {
  editing.value = null
  Object.assign(editForm, { name: '', username: '', password: '', mobile: '', orgId: '', deptId: '', idType: 'EMPLOYEE' })
  editOpen.value = true
}

function openEdit(user: User) {
  editing.value = user
  Object.assign(editForm, {
    name: user.name, username: '', password: '', mobile: user.mobile,
    orgId: user.orgId, deptId: user.deptId, idType: user.idType
  })
  editOpen.value = true
}

async function submitEdit() {
  if (!editForm.name.trim()) { message.warning('请输入姓名'); return }
  submitting.value = true
  try {
    if (editing.value) {
      await updateUser(editing.value.identityId, {
        name: editForm.name, orgId: editForm.orgId, deptId: editForm.deptId
      })
      message.success('用户已更新')
    } else {
      if (!editForm.username.trim() || editForm.password.length < 6) {
        message.warning('请填写账号和至少 6 位密码')
        return
      }
      await createUser({
        name: editForm.name, username: editForm.username.trim(), password: editForm.password,
        mobile: editForm.mobile || undefined, orgId: editForm.orgId || undefined, idType: editForm.idType
      })
      message.success('用户已创建')
    }
    editOpen.value = false
    await loadUsers()
  } finally {
    submitting.value = false
  }
}

function openPassword(user: User) {
  currentUser.value = user
  newPassword.value = ''
  pwdOpen.value = true
}

async function submitPassword() {
  if (newPassword.value.length < 6) { message.warning('密码至少 6 位'); return }
  if (!currentUser.value) return
  submitting.value = true
  try {
    await changePassword(currentUser.value.identityId, newPassword.value)
    message.success('密码已修改')
    pwdOpen.value = false
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(user: User, action: 'disable' | 'enable') {
  if (action === 'disable') await disableUser(user.identityId)
  else await enableUser(user.identityId)
  message.success(action === 'disable' ? '用户已停用' : '用户已启用')
  await loadUsers()
}

function idTypeLabel(t: string) {
  return ({ EMPLOYEE: '内部员工', PARTNER: '供应商', AUDITOR: '审计方', SERVICE: '系统服务' } as Record<string, string>)[t] || t
}
function idTypeColor(t: string) {
  return ({ EMPLOYEE: 'blue', PARTNER: 'orange', AUDITOR: 'purple', SERVICE: 'default' } as Record<string, string>)[t] || 'default'
}
function statusLabel(s: string) {
  return ({ ACTIVE: '正常', DISABLED: '停用', PROSPECT: '潜在', PENDING_APPROVAL: '待审批', LAPSED: '不活跃' } as Record<string, string>)[s] || s
}

onMounted(loadUsers)
</script>

<style scoped>
.users-page { width: 100%; }
.users-card { border-radius: 8px; }
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}
.title { font-size: 18px; margin: 0 0 4px; color: #1f2937; }
.subtitle { font-size: 13px; margin: 0; color: #98a2b3; }
.name-cell { font-weight: 500; color: #1f2937; }
.pwd-tip { font-size: 13px; color: #667085; margin: 0 0 12px; }
.sync-alert { margin-bottom: 16px; }
.sync-note { margin-left: 12px; color: #98a2b3; }
</style>
