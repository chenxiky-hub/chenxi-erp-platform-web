<template>
  <div>
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>身份列表</span>
          <el-button size="small" @click="loadData" :loading="loading">刷新</el-button>
        </div>
      </template>

      <el-table :data="identities" v-loading="loading" border stripe>
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="identityId" label="Identity ID" width="180" />
        <el-table-column prop="idType" label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="row.idType === 'EMPLOYEE' ? 'primary' : 'warning'" size="small">
              {{ row.idType }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="mobile" label="手机号" width="140" />
        <el-table-column label="登录绑定" min-width="180">
          <template #default="{ row }">
            <el-tag v-for="b in row.bindings" :key="b.idpType" size="small" class="binding-tag">
              {{ b.idpType }}: {{ b.externalId }}
            </el-tag>
            <span v-if="!row.bindings.length" class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="授权" min-width="200">
          <template #default="{ row }">
            <el-tag v-for="g in row.grants" :key="g.grantId" size="small" type="success" class="binding-tag">
              {{ g.dataScope }} / {{ g.operations }}
            </el-tag>
            <span v-if="!row.grants.length" class="muted">无授权</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'ACTIVE' ? 'success' : 'danger'" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openGrant(row)">授权</el-button>
            <el-button
              link
              type="danger"
              size="small"
              :disabled="row.status === 'DISABLED'"
              @click="handleDisable(row)"
            >离职禁用</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="grantVisible" title="审批联动授权" width="440px">
      <div class="dialog-info">为 <b>{{ grantTarget?.name }}</b> 授予权限，审批单号将写入授权来源可回溯。</div>
      <el-form label-width="100px">
        <el-form-item label="数据范围">
          <el-select v-model="grantForm.scope" size="small">
            <el-option label="本部门 (DEPT)" value="DEPT" />
            <el-option label="指定租户 (TENANT)" value="TENANT" />
            <el-option label="全局只读 (GLOBAL_READ)" value="GLOBAL_READ" />
            <el-option label="全局 (GLOBAL)" value="GLOBAL" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作权限">
          <el-input v-model="grantForm.operations" size="small" placeholder="read,write,approve" />
        </el-form-item>
        <el-form-item label="审批单号">
          <el-input v-model="grantForm.approvalId" size="small" placeholder="APPR-001" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button size="small" @click="grantVisible = false">取消</el-button>
        <el-button type="primary" size="small" :loading="grantLoading" @click="submitGrant">确认授权</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { listIdentities, grantByApproval, disableIdentity } from '@/api/iam'
import type { Identity } from '@/types/api'

const identities = ref<Identity[]>([])
const loading = ref(false)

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
    ElMessage.success('授权成功')
    grantVisible.value = false
    await loadData()
  } finally {
    grantLoading.value = false
  }
}

async function handleDisable(row: Identity) {
  try {
    await ElMessageBox.confirm(
      `确认禁用 ${row.name}？将撤销全部授权并写入事件留痕，此操作不可撤销。`,
      '离职禁用',
      { type: 'warning' }
    )
    await disableIdentity(row.identityId)
    ElMessage.success('已禁用')
    await loadData()
  } catch (e) {
    // 用户取消不处理
  }
}

onMounted(loadData)
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; }
.binding-tag { margin: 2px 4px 2px 0; }
.muted { color: #98a2b3; font-size: 12px; }
.dialog-info { margin-bottom: 16px; font-size: 13px; color: #475467; }
</style>
