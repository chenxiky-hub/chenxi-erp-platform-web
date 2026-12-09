<template>
  <div class="login-page">
    <div class="login-card">
      <div class="brand">
        <div class="brand-icon">晨</div>
        <h1>晨溪 ERP</h1>
        <p>面向中小跨境电商的可组合 ERP</p>
      </div>
      <a-form layout="vertical" @finish="handleLogin">
        <a-form-item label="手机号">
          <a-input
            v-model:value="mobile"
            size="large"
            placeholder="请输入手机号"
            @press-enter="handleLogin"
          >
            <template #prefix><UserOutlined /></template>
          </a-input>
        </a-form-item>
        <a-form-item>
          <a-button type="primary" size="large" block :loading="loading" @click="handleLogin">
            登录
          </a-button>
        </a-form-item>
      </a-form>
      <div class="hint">
        演示账号：<code>13800000000</code>（员工） · <code>13900000001</code>（供应商，需先准入）
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined } from '@ant-design/icons-vue'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const mobile = ref('13800000000')
const loading = ref(false)

async function handleLogin() {
  if (!mobile.value.trim()) {
    message.warning('请输入手机号')
    return
  }
  loading.value = true
  try {
    await authStore.login(mobile.value.trim())
    message.success('登录成功')
    router.push({ name: 'Home' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0b1019 0%, #252c38 100%);
}
.login-card {
  width: 400px;
  padding: 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
}
.brand {
  text-align: center;
  margin-bottom: 32px;
}
.brand-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 14px;
  border-radius: 12px;
  background: #1890ff;
  color: #fff;
  font-size: 26px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand h1 {
  font-size: 26px;
  color: #101828;
  margin: 0 0 8px;
}
.brand p {
  font-size: 13px;
  color: #667085;
  margin: 0;
}
.hint {
  margin-top: 20px;
  font-size: 12px;
  color: #98a2b3;
  text-align: center;
  line-height: 1.9;
}
code {
  background: #f2f4f7;
  padding: 2px 6px;
  border-radius: 4px;
  color: #475467;
}
</style>
