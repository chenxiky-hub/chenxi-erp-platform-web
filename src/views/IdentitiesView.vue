<template>
  <div>
    <div class="cx-card">
      <div class="card-header">
        <span>身份列表</span>
        <a-button size="small" :loading="loading" @click="loadData">刷新</a-button>
      </div>

      <a-table :data-source="identities" :loading="loading" :columns="columns" row-key="identityId" bordered size="middle" pagination={false} scroll={{ x: 1100 }}>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'idType'">
            <a-tag :color="record.idType === 'EMPLOYEE' ? 'blue' : 'orange'">{{ record.idType }}</a-tag>
          </template>
          <template v-else-if="column.key === 'bindings'">
            <a-tag v-for="b in record.bindings" :key="b.idpType" color="cyan" class="cell-tag">
              {{ b.idpType }}: {{ b.externalId }}
            </a-tag>
            <span v-if="!record.bindings.length" class="muted">—</span>
          </template>
          <template v-else-if="column.key === 'grants'">
            <a-tag v-for="g in record.grants" :key="g.grantId" color="green" class="cell-tag">
              {{ g.dataScope }} / {{ g.operations }}
            </a-tag>
            <span v-if="!record.grants.length" class="muted">无授权</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 'ACTIVE' ? 'green' : 'red'">{{ record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="openGrant(record)">授权</a-button>
            <a-button
              type="link"
              danger
              size="small"
              :disabled="record.status === 'DISABLED'"
              @click="handleDisable(record)"
            >离职禁用</a-button>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal v-model:open="grantVisible" title="审批联动授权" :width="460" @ok="submitGrant" :confirm-loading="grantLoading" ok-text="确认授权" cancel-text="取消">
      <div class="dialog-info">为 <b>{{ grantTarget?.name }}</b> 授予权限，审批单号将写入授权来源可回溯。</div>
      <a-form layout="vertical">
        <a-form-item label="数据范围">
          <a-select v-model:value="grantForm.scope" size="small">
            <a-select-option value="DEPT">本部门 (DEPT)</a-select-option>
            <a-select-option value="TENANT">指定租户 (TENANT)</a-select-option>
            <a-select-option value="GLOBAL_READ">全局只读 (GLOBAL_READ)</a-select-option>
            <a-select-option value="GLOBAL">全局 (GLOBAL)</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="操作权限">
          <a-input v-model:value="grantForm.operations" size="small" placeholder="read,write,approve" />
        </a-form-item>
        <a-form-item label="审批单号">
          <a-input v-model:value="grantForm.approvalId" size="small" placeholder="APPR-001" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, h } from 'vue'
import { Modal, message } from 'ant-design-vue'
import { listIdentities, grantByApproval, disableIdentity } from '@/api/iam'
import type { Identity } from '@/types/api'

const identities = ref<Identity[]>([])
const loading = ref(false)

const columns = [
  { title: '姓名', dataIndex: 'name', key: 'name', width: 120 },
  { title: 'Identity ID', dataIndex: 'identityId', key: 'identityId', width: 170 },
  { title: '类型', dataIndex: 'idType', key: 'idType', width: 110 },
  { title: '手机号', dataIndex: 'mobile', key: 'mobile', width: 140 },
  { title: '登录绑定', key: 'bindings', width: 200 },
  { title: '授权', key: 'grants', width: 200 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' }
]

const grantVisible = ref(false)
const grantLoading = ref(false)
const grantTarget = ref<Identity | null>(null)
const grantForm = reactive({ scope: 'TENANT', operations: 'read', approvalId: '' })

async function loadData() {
  loading.value = true
  try {
    identities.value = await listIdentities()
  } finally {
    loading.value = false
  }
}

function openGrant(row: Identity) {
  grantTarget.value = row
  grantForm.scope = 'TENANT'
  grantForm.operations = 'read'
  grantForm.approvalId = ''
  grantVisible.value = true
}

async function submitGrant() {
  if (!grantTarget.value) return
  grantLoading.value = true
  try {
    await grantByApproval(grantTarget.value.identityId, { ...grantForm })
    message.success('授权成功')
    grantVisible.value = false
    await loadData()
  } finally {
    grantLoading.value = false
  }
}

function handleDisable(row: Identity) {
  Modal.confirm({
    title: '离职禁用',
    content: h('div', {}, [
      `确认禁用 ${row.name}？将撤销全部授权并写入事件留痕，此操作不可撤销。`
    ]),
    okText: '确认',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      await disableIdentity(row.identityId)
      message.success('已禁用')
      await loadData()
    }
  })
}

onMounted(loadData)
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  font-weight: 600;
  color: #101828;
  border-bottom: 1px solid #f0f2f5;
}
.card-header + :deep(.ant-table-wrapper) {
  padding: 8px 12px 16px;
}
.cell-tag {
  margin: 2px 4px 2px 0;
}
.muted {
  color: #98a2b3;
  font-size: 12px;
}
.dialog-info {
  margin-bottom: 16px;
  font-size: 13px;
  color: #475467;
}
</style>
