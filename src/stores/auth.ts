import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi } from '@/api/iam'
import type { LoginResult } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('cx_token') || '')
  const identityId = ref<string>(localStorage.getItem('cx_identity') || '')
  // 登录名：登录账号/手机号/第三方 unionId，用于水印与顶部展示。兼容旧登录态回退 identityId。
  const loginName = ref<string>(localStorage.getItem('cx_login_name') || '')
  const idType = ref<string>(localStorage.getItem('cx_id_type') || '')

  const isLoggedIn = computed(() => !!token.value)
  const displayName = computed(() => loginName.value || identityId.value || '未登录')

  /** 统一写入登录态：四种登录方式共用，避免各自重复 localStorage 逻辑 */
  function setSession(result: LoginResult) {
    token.value = result.token
    identityId.value = result.identityId
    loginName.value = result.loginName
    idType.value = result.idType
    localStorage.setItem('cx_token', result.token)
    localStorage.setItem('cx_identity', result.identityId)
    localStorage.setItem('cx_login_name', result.loginName)
    localStorage.setItem('cx_id_type', result.idType)
  }

  /** 历史手机号直登（保留兼容） */
  async function login(mobile: string) {
    const result = await loginApi(mobile)
    setSession(result)
    return result
  }

  function logout() {
    token.value = ''
    identityId.value = ''
    loginName.value = ''
    idType.value = ''
    localStorage.removeItem('cx_token')
    localStorage.removeItem('cx_identity')
    localStorage.removeItem('cx_login_name')
    localStorage.removeItem('cx_id_type')
  }

  return { token, identityId, loginName, idType, displayName, isLoggedIn, setSession, login, logout }
})
