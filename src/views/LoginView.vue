<template>
  <div class="login-page">
    <div class="login-card">
      <div class="brand">
        <div class="brand-icon">晨</div>
        <h1>晨溪 ERP</h1>
        <p>面向中小跨境电商的可组合 ERP</p>
      </div>

      <a-tabs v-model:activeKey="activeTab" centered class="login-tabs">
        <!-- ① 账号密码 -->
        <a-tab-pane key="password" tab="账号密码">
          <a-form layout="vertical" :model="pwdForm" @finish="handlePasswordLogin">
            <a-form-item label="账号">
              <a-input v-model:value="pwdForm.username" size="large" placeholder="请输入账号">
                <template #prefix><UserOutlined /></template>
              </a-input>
            </a-form-item>
            <a-form-item label="密码">
              <a-input-password v-model:value="pwdForm.password" size="large" placeholder="请输入密码">
                <template #prefix><LockOutlined /></template>
              </a-input-password>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" size="large" block html-type="submit" :loading="loading">
                登录
              </a-button>
            </a-form-item>
          </a-form>
        </a-tab-pane>

        <!-- ② 手机验证码 -->
        <a-tab-pane key="sms" tab="验证码登录">
          <a-form layout="vertical" :model="smsForm" @finish="handleSmsLogin">
            <a-form-item label="手机号">
              <a-input v-model:value="smsForm.mobile" size="large" placeholder="请输入手机号" :maxlength="11">
                <template #prefix><MobileOutlined /></template>
              </a-input>
            </a-form-item>
            <a-form-item label="验证码">
              <div class="code-row">
                <a-input v-model:value="smsForm.code" size="large" placeholder="6 位验证码" :maxlength="6">
                  <template #prefix><SafetyCertificateOutlined /></template>
                </a-input>
                <a-button size="large" :disabled="smsCooldown > 0" :loading="sending" @click="handleSendCode">
                  {{ smsCooldown > 0 ? `${smsCooldown}s` : '获取验证码' }}
                </a-button>
              </div>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" size="large" block html-type="submit" :loading="loading">
                登录 / 注册
              </a-button>
            </a-form-item>
          </a-form>
          <div v-if="devCode" class="dev-code">演示验证码：<code>{{ devCode }}</code>（dev 环境透出）</div>
        </a-tab-pane>

        <!-- ③ 飞书 -->
        <a-tab-pane key="feishu" tab="飞书">
          <div class="sso-pane">
            <p class="sso-desc">{{ ssoDesc('feishu') }}</p>
            <a-button size="large" block type="primary" :loading="ssoLoading" @click="handleThirdParty('feishu')">
              <template #icon><span class="sso-mark fs">飞</span></template>
              {{ ssoMode === 'real' ? '跳转飞书授权' : '飞书演示登录' }}
            </a-button>
            <a-input
              v-if="ssoMode === 'mock'"
              class="sso-code"
              v-model:value="feishuCode"
              placeholder="演示授权码（dev），如 feishu-u-001"
            />
            <div v-else class="sso-tip">
              将跳转飞书授权页；回调地址需在开放平台配置为 <code>{{ redirectUri }}</code>
            </div>
          </div>
        </a-tab-pane>

        <!-- ④ 钉钉 -->
        <a-tab-pane key="dingtalk" tab="钉钉">
          <div class="sso-pane">
            <p class="sso-desc">{{ ssoDesc('dingtalk') }}</p>
            <a-button size="large" block type="primary" :loading="ssoLoading" @click="handleThirdParty('dingtalk')">
              <template #icon><span class="sso-mark dt">钉</span></template>
              {{ ssoMode === 'real' ? '跳转钉钉授权' : '钉钉演示登录' }}
            </a-button>
            <a-input
              v-if="ssoMode === 'mock'"
              class="sso-code"
              v-model:value="dingtalkCode"
              placeholder="演示授权码（dev），如 dingtalk-u-001"
            />
            <div v-else class="sso-tip">
              将跳转钉钉授权页；回调域名需在开放平台配置为 <code>{{ redirectUri }}</code>
            </div>
          </div>
        </a-tab-pane>
      </a-tabs>

      <div class="hint">
        演示账号：<code>13800000000</code> / <code>123456</code>（员工）<br />
        第三方登录当前为 <b>{{ ssoMode === 'real' ? '真实 OAuth2' : 'mock 演示' }}</b> 模式
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  UserOutlined, LockOutlined, MobileOutlined, SafetyCertificateOutlined
} from '@ant-design/icons-vue'
import { useAuthStore } from '@/stores/auth'
import {
  loginByPassword, sendSmsCode, loginBySms, loginByFeishu, loginByDingtalk,
  getIdpMode, getAuthorizeUrl
} from '@/api/iam'
import type { LoginResult } from '@/types/api'

const router = useRouter()
const authStore = useAuthStore()

const activeTab = ref('password')
const loading = ref(false)
const ssoLoading = ref(false)
const sending = ref(false)
const smsCooldown = ref(0)
const devCode = ref('')
const ssoMode = ref<'mock' | 'real'>('mock')
let cooldownTimer: ReturnType<typeof setInterval> | null = null

/** 真实模式必须把该地址配置到飞书/钉钉开放平台，且需公网可达 */
const redirectUri =
  (import.meta.env.VITE_IDP_REDIRECT_URI as string | undefined) ||
  `${window.location.origin}/auth/callback`

const pwdForm = reactive({ username: '13800000000', password: '123456' })
const smsForm = reactive({ mobile: '', code: '' })
const feishuCode = ref('feishu-u-001')
const dingtalkCode = ref('dingtalk-u-001')

function ssoDesc(provider: 'feishu' | 'dingtalk') {
  const label = provider === 'feishu' ? '飞书' : '钉钉'
  return ssoMode.value === 'real'
    ? `使用${label}企业账号授权登录，unionId 归一，首次登录自动创建账号（最小权限）。`
    : `mock 演示：授权码即模拟 unionId，无需企业凭证即可跑通${label}登录与 JIT 建账号。`
}

function finishLogin(result: LoginResult) {
  authStore.setSession(result)
  message.success(`登录成功，欢迎 ${result.loginName}`)
  router.push({ name: 'Home' })
}

onMounted(async () => {
  try {
    const { mode } = await getIdpMode()
    ssoMode.value = mode === 'real' ? 'real' : 'mock'
  } catch {
    ssoMode.value = 'mock'
  }
})

async function handlePasswordLogin() {
  if (!pwdForm.username.trim() || !pwdForm.password) {
    message.warning('请输入账号和密码')
    return
  }
  loading.value = true
  try {
    finishLogin(await loginByPassword(pwdForm.username.trim(), pwdForm.password))
  } finally {
    loading.value = false
  }
}

async function handleSendCode() {
  if (!/^1[3-9]\d{9}$/.test(smsForm.mobile)) {
    message.warning('请输入正确的手机号')
    return
  }
  sending.value = true
  try {
    const result = await sendSmsCode(smsForm.mobile)
    message.success('验证码已发送')
    if (result.devCode) {
      devCode.value = result.devCode
      smsForm.code = result.devCode
    }
    smsCooldown.value = 60
    cooldownTimer = setInterval(() => {
      if (smsCooldown.value > 0) smsCooldown.value--
      else if (cooldownTimer) clearInterval(cooldownTimer)
    }, 1000)
  } finally {
    sending.value = false
  }
}

async function handleSmsLogin() {
  if (!/^1[3-9]\d{9}$/.test(smsForm.mobile)) {
    message.warning('请输入正确的手机号')
    return
  }
  if (!/^\d{6}$/.test(smsForm.code)) {
    message.warning('请输入 6 位验证码')
    return
  }
  loading.value = true
  try {
    finishLogin(await loginBySms(smsForm.mobile, smsForm.code))
  } finally {
    loading.value = false
  }
}

async function handleThirdParty(provider: 'feishu' | 'dingtalk') {
  ssoLoading.value = true
  try {
    if (ssoMode.value === 'real') {
      // 真实 OAuth2：取授权页 + 一次性 state，前端保存后在回调页带回校验
      const result = await getAuthorizeUrl(provider, redirectUri)
      if (!result.authorizeUrl) {
        message.error('未获取到授权页地址，请检查后端 idp 配置')
        return
      }
      sessionStorage.setItem('cx_idp_provider', provider)
      sessionStorage.setItem('cx_idp_state', result.state || '')
      window.location.href = result.authorizeUrl
      return
    }
    // mock 演示：授权码即模拟 unionId
    const code = provider === 'feishu' ? feishuCode.value.trim() : dingtalkCode.value.trim()
    if (!code) {
      message.warning(`请输入${provider === 'feishu' ? '飞书' : '钉钉'}演示授权码`)
      return
    }
    const result = provider === 'feishu'
      ? await loginByFeishu(code)
      : await loginByDingtalk(code)
    finishLogin(result)
  } finally {
    ssoLoading.value = false
  }
}

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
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
  width: 420px;
  padding: 36px 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.3);
}
.brand {
  text-align: center;
  margin-bottom: 20px;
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
.login-tabs {
  margin-top: 4px;
}
.code-row {
  display: flex;
  gap: 10px;
}
.code-row :deep(.ant-input-affix-wrapper) {
  flex: 1;
}
.dev-code {
  margin-top: -8px;
  font-size: 12px;
  color: #d46b08;
}
.sso-pane {
  padding: 8px 0 4px;
}
.sso-desc {
  font-size: 13px;
  color: #667085;
  line-height: 1.7;
  margin: 0 0 16px;
}
.sso-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  color: #fff;
  font-size: 11px;
  font-weight: 600;
}
.sso-mark.fs { background: #3370ff; }
.sso-mark.dt { background: #1677ff; }
.sso-code {
  margin-top: 14px;
}
.sso-tip {
  margin-top: 12px;
  font-size: 12px;
  color: #98a2b3;
  line-height: 1.7;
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
  word-break: break-all;
}
</style>
