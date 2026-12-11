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
  // RBAC：角色编码与按钮权限（登录响应携带；旧登录态为空数组，重新登录后填充）
  const roles = ref<string[]>(JSON.parse(localStorage.getItem('cx_roles') || '[]'))
  const permissions = ref<string[]>(JSON.parse(localStorage.getItem('cx_permissions') || '[]'))

  const isLoggedIn = computed(() => !!token.value)
  const displayName = computed(() => loginName.value || identityId.value || '未登录')
  const isAdmin = computed(() => roles.value.includes('admin'))

  /** 统一写入登录态：四种登录方式共用，避免各自重复 localStorage 逻辑 */
  function setSession(result: LoginResult) {
    token.value = result.token
    identityId.value = result.identityId
    loginName.value = result.loginName
    idType.value = result.idType
    roles.value = result.roles || []
    permissions.value = result.permissions || []
    localStorage.setItem('cx_token', result.token)
    localStorage.setItem('cx_identity', result.identityId)
    localStorage.setItem('cx_login_name', result.loginName)
    localStorage.setItem('cx_id_type', result.idType)
    localStorage.setItem('cx_roles', JSON.stringify(result.roles || []))
    localStorage.setItem('cx_permissions', JSON.stringify(result.permissions || []))
  }

  /**
   * 权限判断：v-permission 指令与页面逻辑共用。
   * admin 角色直通；否则查 permissions 数组。
   */
  function hasPermission(perm: string): boolean {
    if (roles.value.includes('admin')) return true
    return permissions.value.includes(perm)
  }

  function hasAnyPermission(perms: string[]): boolean {
    return perms.some(hasPermission)
  }

  function hasAllPermissions(perms: string[]): boolean {
    return perms.every(hasPermission)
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
    roles.value = []
    permissions.value = []
    localStorage.removeItem('cx_token')
    localStorage.removeItem('cx_identity')
    localStorage.removeItem('cx_login_name')
    localStorage.removeItem('cx_id_type')
    localStorage.removeItem('cx_roles')
    localStorage.removeItem('cx_permissions')
  }

  return {
    token, identityId, loginName, idType, roles, permissions,
    isLoggedIn, displayName, isAdmin,
    setSession, login, logout,
    hasPermission, hasAnyPermission, hasAllPermissions
  }
})
