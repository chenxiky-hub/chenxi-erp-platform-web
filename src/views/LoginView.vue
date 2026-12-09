<template>
  <div class="login-page">
    <div class="login-card">
      <div class="brand">
        <h1>晨溪 ERP</h1>
        <p>面向中小跨境电商的可组合 ERP</p>
      </div>
      <el-form @submit.prevent="handleLogin">
        <el-form-item>
          <el-input
            v-model="mobile"
            placeholder="请输入手机号"
            size="large"
            prefix-icon="User"
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="large" class="submit" :loading="loading" @click="handleLogin">
            登录
          </el-button>
        </el-form-item>
      </el-form>
      <div class="hint">
        演示账号：<code>13800000000</code>（员工） · <code>13900000001</code>（供应商，需先准入）
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const mobile = ref('13800000000')
const loading = ref(false)

async function handleLogin() {
  if (!mobile.value.trim()) {
    ElMessage.warning('请输入手机号')
    return
  }
  loading.value = true
  try {
    await authStore.login(mobile.value.trim())
    ElMessage.success('登录成功')
    router.push({ name: 'Identities' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page { height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1d2939 0%, #344054 100%); }
.login-card { width: 400px; padding: 40px; background: #fff; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,.2); }
.brand { text-align: center; margin-bottom: 32px; }
.brand h1 { font-size: 28px; color: #101828; margin: 0 0 8px; }
.brand p { font-size: 13px; color: #667085; margin: 0; }
.submit { width: 100%; }
.hint { margin-top: 20px; font-size: 12px; color: #98a2b3; text-align: center; line-height: 1.8; }
code { background: #f2f4f7; padding: 2px 6px; border-radius: 4px; color: #475467; }
</style>
