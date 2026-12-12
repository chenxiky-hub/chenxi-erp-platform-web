<template>
  <div class="rbac-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">角色管理</h2>
          <p class="subtitle">RBAC 授权载体 · 菜单授权整体替换 · 授权变更即时撤销相关 token</p>
        </div>
        <a-space wrap>
          <a-button @click="loadRoles" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'system:role:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>新建角色
          </a-button>
        </a-space>
      </div>

      <a-table
        :columns="columns"
        :data-source="roles"
        :loading="loading"
        row-key="roleId"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'roleCode'">
            <a-tag color="blue">{{ record.roleCode }}</a-tag>
            <a-tag v-if="record.builtIn" color="gold">内置</a-tag>
          </template>
          <template v-else-if="column.key === 'menuIds'">
            {{ record.menuIds.length }} 个节点
          </template>
          <template v-else-if="column.key === 'status'">
            <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status === 'ACTIVE' ? '启用' : '停用'" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button v-permission="'system:role:grant'" type="link" size="small" @click="openGrant(record)">菜单授权</a-button>
              <a-button v-permission="'system:role:edit'" type="link" size="small" @click="openEdit(record)">编辑</a-button>
              <a-button v-permission="'system:role:grant'" type="link" size="small" @click="openAssign(record)">分配用户</a-button>
              <a-popconfirm
                v-if="record.status === 'ACTIVE' && !record.builtIn"
                title="停用后该角色下用户 token 将立即失效，确认停用？"
                @confirm="toggleStatus(record, 'disable')"
              >
                <a-button type="link" size="small" danger>停用</a-button>
              </a-popconfirm>
              <a-popconfirm
                v-else-if="record.status !== 'ACTIVE' && !record.builtIn"
                title="确认启用该角色？"
                @confirm="toggleStatus(record, 'enable')"
              >
                <a-button type="link" size="small">启用</a-button>
              </a-popconfirm>
              <a-popconfirm
                v-if="!record.builtIn"
                title="删除角色会同时解除全部用户分配与菜单授权，确认？"
                @confirm="removeRole(record)"
              >
                <a-button type="link" size="small" danger>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新建/编辑角色 -->
    <a-modal
      v-model:open="editOpen"
      :title="editing ? '编辑角色' : '新建角色'"
      @ok="submitEdit"
      :confirm-loading="submitting"
      destroy-on-close
    >
      <a-form layout="vertical" :model="editForm">
        <a-form-item label="角色编码" v-if="!editing">
          <a-input v-model:value="editForm.roleCode" placeholder="如 buyer（唯一，创建后不可改）" />
        </a-form-item>
        <a-form-item label="角色名称"><a-input v-model:value="editForm.roleName" placeholder="如 采购员" /></a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="editForm.roleSort" :min="0" style="width: 100%" /></a-form-item>
        <a-form-item label="备注"><a-textarea v-model:value="editForm.remark" :rows="2" placeholder="选填" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 菜单授权 -->
    <a-modal
      v-model:open="grantOpen"
      :title="`菜单授权 · ${grantingRole?.roleName || ''}`"
      @ok="submitGrant"
      :confirm-loading="submitting"
      width="480px"
      destroy-on-close
    >
      <p class="grant-tip">整体替换该角色的菜单授权面，保存后相关用户 token 立即失效（重登生效）。</p>
      <a-tree
        v-model:checkedKeys="checkedMenuIds"
        checkable
        :tree-data="menuTreeData"
        :field-names="{ title: 'menuName', key: 'menuId', children: 'children' }"
        default-expand-all
      />
    </a-modal>

    <!-- 用户分配 -->
    <a-modal
      v-model:open="assignOpen"
      :title="`分配用户 · ${assigningRole?.roleName || ''}`"
      :footer="null"
      width="640px"
      destroy-on-close
    >
      <div class="assign-section">
        <h4>已分配用户</h4>
        <a-space wrap>
          <a-tag v-for="id in assignedIds" :key="id" closable @close="() => revokeUser(id)">
            {{ id }}
          </a-tag>
          <span v-if="assignedIds.length === 0" class="empty-hint">暂无</span>
        </a-space>
      </div>
      <a-divider />
      <div class="assign-section">
        <h4>添加用户</h4>
        <a-space>
          <a-select
            v-model:value="selectedUserId"
            show-search
            placeholder="选择用户"
            style="width: 360px"
            :filter-option="filterUser"
          >
            <a-select-option v-for="u in users" :key="u.identityId" :value="u.identityId">
              {{ u.name }}（{{ u.mobile || u.identityId }}）
            </a-select-option>
          </a-select>
          <a-button type="primary" :disabled="!selectedUserId" :loading="submitting" @click="assignUser">分配</a-button>
        </a-space>
      </div>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import {
  listRoles, createRole, updateRole, changeRoleStatus, deleteRole,
  grantRoleMenus, getRoleMenuIds, assignRoleIdentity, revokeRoleIdentity, listRoleIdentities
} from '@/api/rbac'
import { listMenuTree } from '@/api/rbac'
import { listUsers } from '@/api/iam'
import type { Role, MenuNode, User } from '@/types/api'

const roles = ref<Role[]>([])
const menuTree = ref<MenuNode[]>([])
const users = ref<User[]>([])
const loading = ref(false)
const submitting = ref(false)

const columns = [
  { title: '角色名称', dataIndex: 'roleName', key: 'roleName' },
  { title: '编码', key: 'roleCode' },
  { title: '排序', dataIndex: 'roleSort', width: 80 },
  { title: '授权面', key: 'menuIds', width: 110 },
  { title: '状态', key: 'status', width: 100 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 320 }
]

// ===== 新建/编辑 =====
const editOpen = ref(false)
const editing = ref<Role | null>(null)
const editForm = reactive({ roleCode: '', roleName: '', roleSort: 0, remark: '' })

function openCreate() {
  editing.value = null
  Object.assign(editForm, { roleCode: '', roleName: '', roleSort: 0, remark: '' })
  editOpen.value = true
}

function openEdit(role: Role) {
  editing.value = role
  Object.assign(editForm, { roleCode: role.roleCode, roleName: role.roleName, roleSort: role.roleSort, remark: role.remark })
  editOpen.value = true
}

async function submitEdit() {
  submitting.value = true
  try {
    if (editing.value) {
      await updateRole(editing.value.roleId, { roleName: editForm.roleName, roleSort: editForm.roleSort, remark: editForm.remark })
      message.success('角色已更新')
    } else {
      await createRole({ roleCode: editForm.roleCode, roleName: editForm.roleName, roleSort: editForm.roleSort, remark: editForm.remark })
      message.success('角色已创建')
    }
    editOpen.value = false
    await loadRoles()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function toggleStatus(role: Role, action: 'enable' | 'disable') {
  try {
    await changeRoleStatus(role.roleId, action)
    message.success(action === 'disable' ? '已停用，相关用户 token 已失效' : '已启用')
    await loadRoles()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  }
}

async function removeRole(role: Role) {
  try {
    await deleteRole(role.roleId)
    message.success('角色已删除')
    await loadRoles()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  }
}

// ===== 菜单授权 =====
const grantOpen = ref(false)
const grantingRole = ref<Role | null>(null)
const checkedMenuIds = ref<string[]>([])

const menuTreeData = menuTree

async function openGrant(role: Role) {
  grantingRole.value = role
  checkedMenuIds.value = await getRoleMenuIds(role.roleId)
  grantOpen.value = true
}

async function submitGrant() {
  if (!grantingRole.value) return
  submitting.value = true
  try {
    await grantRoleMenus(grantingRole.value.roleId, checkedMenuIds.value)
    message.success('授权已保存，相关用户需重新登录生效')
    grantOpen.value = false
    await loadRoles()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '授权失败')
  } finally {
    submitting.value = false
  }
}

// ===== 用户分配 =====
const assignOpen = ref(false)
const assigningRole = ref<Role | null>(null)
const assignedIds = ref<string[]>([])
const selectedUserId = ref<string | undefined>(undefined)

async function openAssign(role: Role) {
  assigningRole.value = role
  selectedUserId.value = undefined
  assignedIds.value = await listRoleIdentities(role.roleId)
  if (users.value.length === 0) {
    const page = await listUsers({ pageNum: 1, pageSize: 100 })
    users.value = page.rows
  }
  assignOpen.value = true
}

async function assignUser() {
  if (!assigningRole.value || !selectedUserId.value) return
  submitting.value = true
  try {
    await assignRoleIdentity(assigningRole.value.roleId, selectedUserId.value)
    message.success('已分配，该用户需重新登录获取新权限')
    assignedIds.value.push(selectedUserId.value)
    selectedUserId.value = undefined
  } catch (e: any) {
    message.error(e?.response?.data?.message || '分配失败')
  } finally {
    submitting.value = false
  }
}

async function revokeUser(identityId: string) {
  if (!assigningRole.value) return
  try {
    await revokeRoleIdentity(assigningRole.value.roleId, identityId)
    message.success('已取消分配')
    assignedIds.value = assignedIds.value.filter(id => id !== identityId)
  } catch (e: any) {
    message.error(e?.response?.data?.message || '取消失败')
  }
}

function filterUser(input: string, option: any) {
  const label = option?.children?.[0]?.children || ''
  return String(label).toLowerCase().includes(input.toLowerCase())
}

// ===== 加载 =====
async function loadRoles() {
  loading.value = true
  try {
    roles.value = await listRoles()
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadRoles()
  menuTree.value = await listMenuTree()
})
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.grant-tip { color: #999; font-size: 13px; margin-bottom: 12px; }
.assign-section h4 { margin: 0 0 8px; }
.empty-hint { color: #bbb; }
</style>
