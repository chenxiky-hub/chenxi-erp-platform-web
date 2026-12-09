<template>
  <div>
    <div class="cx-card form-card">
      <div class="card-header">供应商准入</div>
      <div class="card-body">
        <div class="tip">模拟审批通过：创建供应商身份并授予最小权限。未审批的账号不具备交易权限。</div>
        <a-form :model="form" layout="vertical">
          <a-row :gutter="24">
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="供应商名称">
                <a-input v-model:value="form.name" placeholder="测试供应商" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="手机号">
                <a-input v-model:value="form.mobile" placeholder="13900000002" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="供应商 ID">
                <a-input v-model:value="form.vendorId" placeholder="vendor-2" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="12" :xl="8">
              <a-form-item label="审批单号">
                <a-input v-model:value="form.approvalId" placeholder="APPR-002" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item>
            <a-button type="primary" :loading="loading" @click="submit">提交准入</a-button>
          </a-form-item>
        </a-form>
        <div v-if="result" class="result">
          准入成功，Identity ID：<code>{{ result }}</code>
          <a-button type="link" size="small" @click="goIdentities">查看身份列表</a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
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
    message.warning('请填写供应商名称和手机号')
    return
  }
  loading.value = true
  try {
    const res = await createPartner({ ...form })
    result.value = res.identityId
    message.success('供应商准入成功')
  } finally {
    loading.value = false
  }
}

function goIdentities() {
  router.push({ name: 'Identities' })
}
</script>

<style scoped>
.form-card {
  width: 100%;
}
.card-header {
  padding: 14px 16px;
  font-weight: 600;
  color: #101828;
  border-bottom: 1px solid #f0f2f5;
}
.card-body {
  padding: 20px 16px 8px;
}
.tip {
  font-size: 13px;
  color: #475467;
  margin-bottom: 20px;
}
.result {
  margin-top: 16px;
  padding: 12px;
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 6px;
  font-size: 13px;
}
code {
  background: #d9f7be;
  padding: 2px 6px;
  border-radius: 4px;
}
</style>
