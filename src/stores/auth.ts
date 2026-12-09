import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi } from '@/api/iam'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('cx_token') || '')
  const identityId = ref<string>(localStorage.getItem('cx_identity') || '')
  // 登录名：登录手机号，用于页面水印与顶部展示。兼容旧登录态：无值时回退 identityId。
  const loginName = ref<string>(localStorage.getItem('cx_login_name') || '')

  const isLoggedIn = computed(() => !!token.value)
  const displayName = computed(() => loginName.value || identityId.value || '未登录')

  async function login(mobile: string) {
    const result = await loginApi(mobile)
    token.value = result.token
    identityId.value = result.identityId
    loginName.value = mobile
    localStorage.setItem('cx_token', result.token)
    localStorage.setItem('cx_identity', result.identityId)
    localStorage.setItem('cx_login_name', mobile)
    return result
  }

  function logout() {
    token.value = ''
    identityId.value = ''
    loginName.value = ''
    localStorage.removeItem('cx_token')
    localStorage.removeItem('cx_identity')
    localStorage.removeItem('cx_login_name')
  }

  return { token, identityId, loginName, displayName, isLoggedIn, login, logout }
})
