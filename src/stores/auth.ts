import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi } from '@/api/iam'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('cx_token') || '')
  const identityId = ref<string>(localStorage.getItem('cx_identity') || '')

  const isLoggedIn = computed(() => !!token.value)

  async function login(mobile: string) {
    const result = await loginApi(mobile)
    token.value = result.token
    identityId.value = result.identityId
    localStorage.setItem('cx_token', result.token)
    localStorage.setItem('cx_identity', result.identityId)
    return result
  }

  function logout() {
    token.value = ''
    identityId.value = ''
    localStorage.removeItem('cx_token')
    localStorage.removeItem('cx_identity')
  }

  return { token, identityId, isLoggedIn, login, logout }
})
