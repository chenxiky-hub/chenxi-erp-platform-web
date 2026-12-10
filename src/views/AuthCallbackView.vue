<template>
  <div class="callback-page">
    <a-card class="callback-card" :bordered="false">
      <template v-if="phase === 'processing'">
        <a-spin size="large" />
        <h2>正在完成{{ providerLabel }}登录</h2>
        <p>正在用授权码换取身份并签发会话，请稍候…</p>
      </template>
      <template v-else-if="phase === 'error'">
        <a-result status="error" title="登录未完成" :sub-title="errorMsg">
          <template #extra>
            <a-button type="primary" @click="backToLogin">返回登录页</a-button>
          </template>
        </a-result>
      </template>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { useAuthStore } from '@/stores/auth'
import { loginByFeishu, loginByDingtalk } from '@/api/iam'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const phase = ref<'processing' | 'error'>('processing')
const errorMsg = ref('')
const providerLabel = computed(() =>
  (sessionStorage.getItem('cx_idp_provider') || '') === 'dingtalk' ? '钉钉' : '飞书'
)

function backToLogin() {
  sessionStorage.removeItem('cx_idp_provider')
  sessionStorage.removeItem('cx_idp_state')
  router.replace({ name: 'Login' })
}

onMounted(async () => {
  // 飞书/钉钉回调均带 code + state；部分场景用 authCode
  const code = (route.query.code || route.query.authCode) as string | undefined
  const state = (route.query.state as string | undefined) || ''
  const provider = sessionStorage.getItem('cx_idp_provider') as 'feishu' | 'dingtalk' | null
  const expectedState = sessionStorage.getItem('cx_idp_state') || ''

  if (route.query.error) {
    fail(`第三方授权被拒绝：${route.query.error_description || route.query.error}`)
    return
  }
  if (!code) {
    fail('回调缺少授权码 code，请重新发起授权。')
    return
  }
  if (!provider) {
    fail('无法识别登录渠道（会话信息丢失），请重新发起授权。')
    return
  }
  // 前端先比对 state，后端还会做一次性消费校验（防 CSRF / 重放）
  if (expectedState && state !== expectedState) {
    fail('state 校验失败，可能存在 CSRF 风险，已终止登录。')
    return
  }

  try {
    const result = provider === 'dingtalk'
      ? await loginByDingtalk(code, state)
      : await loginByFeishu(code, state)
    sessionStorage.removeItem('cx_idp_provider')
    sessionStorage.removeItem('cx_idp_state')
    authStore.setSession(result)
    message.success(`登录成功，欢迎 ${result.loginName}`)
    router.replace({ name: 'Home' })
  } catch (e) {
    fail(e instanceof Error ? e.message : '授权码换取身份失败，请重新登录。')
  }
})

function fail(msg: string) {
  errorMsg.value = msg
  phase.value = 'error'
}
</script>

<style scoped>
.callback-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0b1019 0%, #252c38 100%);
}
.callback-card {
  width: 460px;
  padding: 40px;
  border-radius: 12px;
  text-align: center;
}
.callback-card h2 {
  margin: 22px 0 8px;
  font-size: 20px;
  color: #101828;
}
.callback-card p {
  margin: 0;
  font-size: 13px;
  color: #667085;
}
</style>
