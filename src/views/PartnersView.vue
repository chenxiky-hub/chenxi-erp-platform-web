<template>
  <div>
    <el-card shadow="never" class="form-card">
      <template #header>
        <div class="card-header"><span>供应商准入</span></div>
      </template>
      <div class="tip">模拟审批通过：创建供应商身份并授予最小权限。未审批的账号不具备交易权限。</div>
      <el-form :model="form" label-width="100px" class="form">
        <el-form-item label="供应商名称">
          <el-input v-model="form.name" placeholder="测试供应商" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.mobile" placeholder="13900000002" />
        </el-form-item>
        <el-form-item label="供应商 ID">
          <el-input v-model="form.vendorId" placeholder="vendor-2" />
        </el-form-item>
        <el-form-item label="审批单号">
          <el-input v-model="form.approvalId" placeholder="APPR-002" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="submit">提交准入</el-button>
        </el-form-item>
      </el-form>
      <div v-if="result" class="result">
        准入成功，Identity ID：<code>{{ result }}</code>
        <el-button link type="primary" size="small" @click="goIdentities">查看身份列表</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createPartner } from '@/api/iam'

const router = useRouter()
const loading = ref(false)
const result = ref('')
const form = reactive({
  name: '测试供应商',
  mobile: '13900000002',
  vendorId: 'vendor-2',
  approvalId: 'APPR-002'
})

async function submit() {
  if (!form.name.trim() || !form.mobile.trim()) {
    ElMessage.warning('请填写供应商名称和手机号')
    return
  }
  loading.value = true
  try {
    const res = await createPartner({ ...form })
    result.value = res.identityId
    ElMessage.success('供应商准入成功')
  } finally {
    loading.value = false
  }
}

function goIdentities() {
  router.push({ name: 'Identities' })
}
</script>

<style scoped>
.form-card { max-width: 640px; }
.card-header { font-weight: 600; }
.tip { font-size: 13px; color: #475467; margin-bottom: 20px; }
.form { max-width: 480px; }
.result { margin-top: 16px; padding: 12px; background: #f0fdf4; border-radius: 6px; font-size: 13px; }
code { background: #dcfce7; padding: 2px 6px; border-radius: 4px; }
</style>
