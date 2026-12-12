<template>
  <div class="dicts-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">字典管理</h2>
          <p class="subtitle">前端下拉 / 单选的统一口径来源 · 同类型下 value 唯一</p>
        </div>
        <a-space wrap>
          <a-input-search
          v-model:value="typeKeyword"
          placeholder="搜索类型编码 / 名称"
          style="width: 220px"
          allow-clear
          @search="onTypeSearch"
        />
        <a-button @click="loadTypes" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'system:dict:add'" type="primary" @click="openCreateType">
            <template #icon><PlusOutlined /></template>新建字典类型
          </a-button>
        </a-space>
      </div>

      <div class="dict-layout">
        <!-- 左：类型列表 -->
        <div class="type-panel">
          <a-menu v-model:selectedKeys="selectedTypeKeys" mode="inline" @click="onTypeSelect">
            <a-menu-item v-for="t in types" :key="t.dictType">
              <div class="type-item">
                <span class="type-name">{{ t.dictName }}</span>
                <span class="type-code">{{ t.dictType }}</span>
                <a-badge :count="t.itemCount" :number-style="{ backgroundColor: '#e6f4ff', color: '#1677ff' }" />
              </div>
            </a-menu-item>
          </a-menu>
        </div>

        <!-- 右：数据项 -->
        <div class="data-panel">
          <template v-if="selectedType">
            <div class="data-header">
              <h3>{{ selectedType.dictName }}（{{ selectedType.dictType }}）</h3>
              <a-space>
                <a-input-search
                  v-model:value="itemKeyword"
                  placeholder="搜索标签 / 值"
                  style="width: 180px"
                  size="small"
                  allow-clear
                  @search="loadItems(String(selectedTypeKeys[0]))"
                />
                <a-button v-permission="'system:dict:add'" size="small" type="primary" @click="openCreateItem">
                  <template #icon><PlusOutlined /></template>新增数据项
                </a-button>
                <a-popconfirm title="删除类型会连同其全部数据项，确认？" @confirm="removeType">
                  <a-button v-permission="'system:dict:edit'" size="small" danger>删除类型</a-button>
                </a-popconfirm>
              </a-space>
            </div>
            <a-table
              :columns="itemColumns"
              :data-source="items"
              :loading="itemsLoading"
              row-key="dictCode"
              :pagination="false"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'isDefault'">
                  <a-tag v-if="record.isDefault" color="green">默认</a-tag>
                  <span v-else class="muted">—</span>
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-space>
                    <a-button v-permission="'system:dict:edit'" type="link" size="small" @click="openEditItem(record)">编辑</a-button>
                    <a-popconfirm title="确认删除该数据项？" @confirm="removeItem(record)">
                      <a-button v-permission="'system:dict:edit'" type="link" size="small" danger>删除</a-button>
                    </a-popconfirm>
                  </a-space>
                </template>
              </template>
            </a-table>
          </template>
          <a-empty v-else description="选择左侧字典类型查看数据项" style="margin-top: 80px" />
        </div>
      </div>
    </a-card>

    <!-- 新建/编辑类型 -->
    <a-modal v-model:open="typeOpen" :title="editingType ? '编辑字典类型' : '新建字典类型'" @ok="submitType" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical" :model="typeForm">
        <a-form-item label="类型编码" v-if="!editingType">
          <a-input v-model:value="typeForm.dictType" placeholder="如 order_status（唯一，创建后不可改）" />
        </a-form-item>
        <a-form-item label="类型名称"><a-input v-model:value="typeForm.dictName" placeholder="如 订单状态" /></a-form-item>
        <a-form-item label="备注"><a-textarea v-model:value="typeForm.remark" :rows="2" placeholder="选填" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 新建/编辑数据项 -->
    <a-modal v-model:open="itemOpen" :title="editingItem ? '编辑数据项' : '新增数据项'" @ok="submitItem" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical" :model="itemForm">
        <a-form-item label="标签（label）"><a-input v-model:value="itemForm.dictLabel" placeholder="如 已发货" /></a-form-item>
        <a-form-item label="值（value）" v-if="!editingItem">
          <a-input v-model:value="itemForm.dictValue" placeholder="如 SHIPPED（同类型唯一，创建后不可改）" />
        </a-form-item>
        <a-form-item label="排序"><a-input-number v-model:value="itemForm.orderNum" :min="0" style="width: 100%" /></a-form-item>
        <a-form-item label="设为默认"><a-switch v-model:checked="itemForm.isDefault" /></a-form-item>
        <a-form-item label="备注"><a-input v-model:value="itemForm.remark" placeholder="选填" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import {
  listDictTypes, createDictType, updateDictType, deleteDictType,
  listDictItems, addDictItem, updateDictItem, deleteDictItem
} from '@/api/rbac'
import type { DictType, DictData } from '@/types/api'

const types = ref<DictType[]>([])
const typeKeyword = ref('')
const itemKeyword = ref('')
const items = ref<DictData[]>([])
const loading = ref(false)
const itemsLoading = ref(false)
const submitting = ref(false)

const selectedTypeKeys = ref<string[]>([])
const selectedType = computed(() => types.value.find(t => t.dictType === selectedTypeKeys.value[0]) || null)

const itemColumns = [
  { title: '标签', dataIndex: 'dictLabel' },
  { title: '值', dataIndex: 'dictValue' },
  { title: '排序', dataIndex: 'orderNum', width: 70 },
  { title: '默认', key: 'isDefault', width: 80 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 150 }
]

// ===== 类型 =====
const typeOpen = ref(false)
const editingType = ref<DictType | null>(null)
const typeForm = reactive({ dictType: '', dictName: '', remark: '' })

function openCreateType() {
  editingType.value = null
  Object.assign(typeForm, { dictType: '', dictName: '', remark: '' })
  typeOpen.value = true
}

function submitType() {
  submitting.value = true
  const finish = async () => {
    if (editingType.value) {
      await updateDictType(editingType.value.dictType, { dictName: typeForm.dictName, remark: typeForm.remark })
      message.success('类型已更新')
    } else {
      await createDictType({ dictType: typeForm.dictType, dictName: typeForm.dictName, remark: typeForm.remark })
      message.success('类型已创建')
    }
    typeOpen.value = false
    await loadTypes()
  }
  finish().catch((e: any) => message.error(e?.response?.data?.message || '操作失败')).finally(() => { submitting.value = false })
}

async function removeType() {
  if (!selectedType.value) return
  try {
    await deleteDictType(selectedType.value.dictType)
    message.success('类型已删除')
    selectedTypeKeys.value = []
    await loadTypes()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '删除失败')
  }
}

// ===== 数据项 =====
const itemOpen = ref(false)
const editingItem = ref<DictData | null>(null)
const itemForm = reactive({ dictLabel: '', dictValue: '', orderNum: 0, isDefault: false, remark: '' })

function openCreateItem() {
  editingItem.value = null
  Object.assign(itemForm, { dictLabel: '', dictValue: '', orderNum: 0, isDefault: false, remark: '' })
  itemOpen.value = true
}

function openEditItem(item: DictData) {
  editingItem.value = item
  Object.assign(itemForm, { dictLabel: item.dictLabel, dictValue: item.dictValue, orderNum: item.orderNum, isDefault: item.isDefault, remark: item.remark })
  itemOpen.value = true
}

async function submitItem() {
  if (!selectedType.value) return
  submitting.value = true
  try {
    if (editingItem.value) {
      await updateDictItem(editingItem.value.dictCode, { dictLabel: itemForm.dictLabel, orderNum: itemForm.orderNum, isDefault: itemForm.isDefault, remark: itemForm.remark })
      message.success('数据项已更新')
    } else {
      await addDictItem(selectedType.value.dictType, { dictLabel: itemForm.dictLabel, dictValue: itemForm.dictValue, orderNum: itemForm.orderNum, isDefault: itemForm.isDefault, remark: itemForm.remark })
      message.success('数据项已新增')
    }
    itemOpen.value = false
    await Promise.all([loadItems(selectedType.value.dictType), loadTypes()])
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function removeItem(item: DictData) {
  try {
    await deleteDictItem(item.dictCode)
    message.success('数据项已删除')
    if (selectedType.value) await Promise.all([loadItems(selectedType.value.dictType), loadTypes()])
  } catch (e: any) {
    message.error(e?.response?.data?.message || '删除失败')
  }
}

// ===== 加载 =====
async function onTypeSelect({ key }: { key: string }) {
  await loadItems(String(key))
}

async function loadItems(dictType: string) {
  itemsLoading.value = true
  try {
    const all = await listDictItems(dictType)
    const kw = itemKeyword.value.trim()
    items.value = kw
      ? all.filter(i => i.dictLabel.includes(kw) || i.dictValue.includes(kw))
      : all
  } finally {
    itemsLoading.value = false
  }
}

async function loadTypes() {
  loading.value = true
  try {
    const all = await listDictTypes()
    const kw = typeKeyword.value.trim()
    types.value = kw
      ? all.filter(t => t.dictType.includes(kw) || t.dictName.includes(kw))
      : all
  } finally {
    loading.value = false
  }
}

function onTypeSearch() {
  loadTypes().then(() => {
    if (types.value.length > 0) {
      selectedTypeKeys.value = [types.value[0].dictType]
      loadItems(types.value[0].dictType)
    }
  })
}

onMounted(async () => {
  await loadTypes()
  if (types.value.length > 0) {
    selectedTypeKeys.value = [types.value[0].dictType]
    await loadItems(types.value[0].dictType)
  }
})
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.dict-layout { display: flex; gap: 16px; min-height: 420px; }
.type-panel { width: 260px; flex-shrink: 0; border-right: 1px solid #f0f0f0; }
.data-panel { flex: 1; min-width: 0; }
.data-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.data-header h3 { margin: 0; }
.type-item { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.type-name { flex-shrink: 0; }
.type-code { color: #999; font-size: 12px; flex: 1; overflow: hidden; text-overflow: ellipsis; }
.muted { color: #ccc; }
</style>
