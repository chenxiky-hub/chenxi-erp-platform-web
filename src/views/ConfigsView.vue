<template>
  <div class="rbac-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">参数设置</h2>
          <p class="subtitle">系统运行时 key-value 配置 · 内置参数不可删除</p>
        </div>
        <a-space wrap>
          <a-input-search
          v-model:value="keyword"
          placeholder="搜索参数键 / 名称 / 值"
          style="width: 260px"
          allow-clear
          @search="loadConfigs"
        />
        <a-button @click="loadConfigs" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'system:config:edit'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>新建参数
          </a-button>
        </a-space>
      </div>

      <a-table
        :columns="columns"
        :data-source="configs"
        :loading="loading"
        row-key="configKey"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'configKey'">
            <code class="key-code">{{ record.configKey }}</code>
            <a-tag v-if="record.builtIn" color="gold">内置</a-tag>
          </template>
          <template v-else-if="column.key === 'configValue'">
            <code class="value-code">{{ record.configValue }}</code>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button v-permission="'system:config:edit'" type="link" size="small" @click="openEdit(record)">编辑</a-button>
              <a-popconfirm v-if="!record.builtIn" title="确认删除该参数？" @confirm="removeConfig(record)">
                <a-button v-permission="'system:config:edit'" type="link" size="small" danger>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新建/编辑 -->
    <a-modal
      v-model:open="editOpen"
      :title="editing ? '编辑参数' : '新建参数'"
      @ok="submit"
      :confirm-loading="submitting"
      destroy-on-close
    >
      <a-form layout="vertical" :model="editForm">
        <a-form-item label="参数键" v-if="!editing">
          <a-input v-model:value="editForm.configKey" placeholder="如 sys.order.sync-interval（唯一，创建后不可改）" />
        </a-form-item>
        <a-form-item label="参数名称"><a-input v-model:value="editForm.configName" placeholder="如 订单同步间隔" /></a-form-item>
        <a-form-item label="参数值"><a-input v-model:value="editForm.configValue" placeholder="如 300" /></a-form-item>
        <a-form-item label="备注"><a-textarea v-model:value="editForm.remark" :rows="2" placeholder="选填" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import { listConfigs, createConfig, updateConfig, deleteConfig } from '@/api/rbac'
import type { SysConfig } from '@/types/api'

const configs = ref<SysConfig[]>([])
const keyword = ref('')
const loading = ref(false)
const submitting = ref(false)

const columns = [
  { title: '参数键', key: 'configKey', width: 260 },
  { title: '参数名称', dataIndex: 'configName' },
  { title: '参数值', key: 'configValue', width: 180 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 140 }
]

const editOpen = ref(false)
const editing = ref<SysConfig | null>(null)
const editForm = reactive({ configKey: '', configName: '', configValue: '', remark: '' })

function openCreate() {
  editing.value = null
  Object.assign(editForm, { configKey: '', configName: '', configValue: '', remark: '' })
  editOpen.value = true
}

function openEdit(config: SysConfig) {
  editing.value = config
  Object.assign(editForm, { configKey: config.configKey, configName: config.configName, configValue: config.configValue, remark: config.remark })
  editOpen.value = true
}

async function submit() {
  submitting.value = true
  try {
    if (editing.value) {
      await updateConfig(editing.value.configKey, { configName: editForm.configName, configValue: editForm.configValue, remark: editForm.remark })
      message.success('参数已更新')
    } else {
      await createConfig({ configKey: editForm.configKey, configName: editForm.configName, configValue: editForm.configValue, remark: editForm.remark })
      message.success('参数已创建')
    }
    editOpen.value = false
    await loadConfigs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function removeConfig(config: SysConfig) {
  try {
    await deleteConfig(config.configKey)
    message.success('参数已删除')
    await loadConfigs()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '删除失败')
  }
}

async function loadConfigs() {
  loading.value = true
  try {
    const all = await listConfigs()
    const kw = keyword.value.trim()
    configs.value = kw
      ? all.filter(c => c.configKey.includes(kw) || c.configName.includes(kw) || c.configValue.includes(kw))
      : all
  } finally {
    loading.value = false
  }
}

onMounted(loadConfigs)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.key-code { background: #f5f5f5; padding: 1px 6px; border-radius: 3px; font-size: 12px; }
.value-code { background: #f0f7ff; padding: 1px 6px; border-radius: 3px; font-size: 12px; color: #1677ff; }
</style>
