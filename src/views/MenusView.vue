<template>
  <div class="rbac-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">菜单管理</h2>
          <p class="subtitle">M 目录 / C 菜单 / F 按钮（权限节点） · 删除需先清空子节点</p>
        </div>
        <a-space wrap>
          <a-button @click="loadTree" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'system:menu:add'" type="primary" @click="openCreate('0')">
            <template #icon><PlusOutlined /></template>新建顶级目录
          </a-button>
        </a-space>
      </div>

      <a-table
        :columns="columns"
        :data-source="treeData"
        :loading="loading"
        row-key="menuId"
        :pagination="false"
        default-expand-all-rows
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'menuName'">
            <span :style="{ fontWeight: record.menuType === 'M' ? 600 : 400 }">{{ record.menuName }}</span>
          </template>
          <template v-else-if="column.key === 'menuType'">
            <a-tag v-if="record.menuType === 'M'" color="cyan">目录</a-tag>
            <a-tag v-else-if="record.menuType === 'C'" color="blue">菜单</a-tag>
            <a-tag v-else color="purple">按钮</a-tag>
          </template>
          <template v-else-if="column.key === 'perms'">
            <code v-if="record.perms" class="perm-code">{{ record.perms }}</code>
            <span v-else class="muted">—</span>
          </template>
          <template v-else-if="column.key === 'path'">
            <code v-if="record.path">{{ record.path }}</code>
            <span v-else class="muted">—</span>
          </template>
          <template v-else-if="column.key === 'visible'">
            <a-tag v-if="record.visible" color="green">显示</a-tag>
            <a-tag v-else>隐藏</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button v-permission="'system:menu:add'" type="link" size="small" @click="openCreate(record.menuId)">加子节点</a-button>
              <a-button v-permission="'system:menu:edit'" type="link" size="small" @click="openEdit(record)">编辑</a-button>
              <a-popconfirm :title="`确认删除「${record.menuName}」？`" @confirm="removeMenu(record)">
                <a-button v-permission="'system:menu:edit'" type="link" size="small" danger>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新建/编辑节点 -->
    <a-modal
      v-model:open="editOpen"
      :title="editing ? '编辑菜单节点' : '新建菜单节点'"
      @ok="submit"
      :confirm-loading="submitting"
      destroy-on-close
    >
      <a-form layout="vertical" :model="editForm">
        <a-form-item label="节点类型">
          <a-radio-group v-model:value="editForm.menuType" :disabled="!!editing">
            <a-radio-button value="M">目录</a-radio-button>
            <a-radio-button value="C">菜单</a-radio-button>
            <a-radio-button value="F">按钮</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="节点名称"><a-input v-model:value="editForm.menuName" placeholder="如 采购管理 / 新增采购单" /></a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="editForm.orderNum" :min="0" style="width: 100%" /></a-form-item>
        <template v-if="editForm.menuType !== 'F'">
          <a-form-item label="路由地址"><a-input v-model:value="editForm.path" placeholder="如 procurement（按钮节点无需填写）" /></a-form-item>
          <a-form-item label="组件路径" v-if="editForm.menuType === 'C'">
            <a-input v-model:value="editForm.component" placeholder="如 procurement/OrderList（前端组件路径）" />
          </a-form-item>
          <a-form-item label="图标"><a-input v-model:value="editForm.icon" placeholder="选填" /></a-form-item>
        </template>
        <a-form-item v-if="editForm.menuType === 'F'" label="权限标识" required>
          <a-input v-model:value="editForm.perms" placeholder="如 system:user:add（按钮必填）" />
        </a-form-item>
        <a-form-item label="是否显示">
          <a-switch v-model:checked="editForm.visible" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { listMenuTree, createMenu, updateMenu, deleteMenu } from '@/api/rbac'
import type { MenuNode } from '@/types/api'

const treeData = ref<MenuNode[]>([])
const loading = ref(false)
const submitting = ref(false)

const columns = [
  { title: '名称', key: 'menuName', width: 260 },
  { title: '类型', key: 'menuType', width: 90 },
  { title: '排序', dataIndex: 'orderNum', width: 70 },
  { title: '路由', key: 'path', width: 140 },
  { title: '权限标识', key: 'perms' },
  { title: '显示', key: 'visible', width: 80 },
  { title: '操作', key: 'action', width: 240 }
]

const editOpen = ref(false)
const editing = ref<MenuNode | null>(null)
const editForm = reactive({
  parentId: '0', menuName: '', menuType: 'C' as 'M' | 'C' | 'F',
  orderNum: 0, path: '', component: '', perms: '', icon: '', visible: true
})

function openCreate(parentId: string) {
  editing.value = null
  Object.assign(editForm, { parentId, menuName: '', menuType: 'C', orderNum: 0, path: '', component: '', perms: '', icon: '', visible: true })
  editOpen.value = true
}

function openEdit(node: MenuNode) {
  editing.value = node
  Object.assign(editForm, {
    parentId: node.parentId, menuName: node.menuName, menuType: node.menuType,
    orderNum: node.orderNum, path: node.path || '', component: node.component || '',
    perms: node.perms || '', icon: node.icon || '', visible: node.visible
  })
  editOpen.value = true
}

async function submit() {
  if (editForm.menuType === 'F' && !editForm.perms) {
    message.warning('按钮节点必须填写权限标识')
    return
  }
  submitting.value = true
  try {
    const data = {
      parentId: editForm.parentId, menuName: editForm.menuName,
      orderNum: editForm.orderNum, path: editForm.path || undefined,
      component: editForm.component || undefined, perms: editForm.perms || undefined,
      icon: editForm.icon || undefined, visible: editForm.visible
    }
    if (editing.value) {
      await updateMenu(editing.value.menuId, data)
      message.success('节点已更新')
    } else {
      await createMenu({ ...data, menuType: editForm.menuType })
      message.success('节点已创建')
    }
    editOpen.value = false
    await loadTree()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function removeMenu(node: MenuNode) {
  try {
    await deleteMenu(node.menuId)
    message.success('节点已删除')
    await loadTree()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '删除失败（可能存在子节点）')
  }
}

async function loadTree() {
  loading.value = true
  try {
    treeData.value = await listMenuTree()
  } finally {
    loading.value = false
  }
}

onMounted(loadTree)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.perm-code { background: #f5f5f5; padding: 1px 6px; border-radius: 3px; font-size: 12px; }
.muted { color: #ccc; }
</style>
