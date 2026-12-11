/**
 * 权限指令 v-permission（对齐 suncent 老系统口径）
 *
 * 用法：
 * - v-permission="'system:user:add'"              单个权限
 * - v-permission="['perm1', 'perm2']"             多权限（AND，默认）
 * - v-permission.or="['perm1', 'perm2']"          多权限（OR）
 *
 * 语义：
 * - admin 角色直通（store hasPermission 已处理）
 * - 未提供权限标识：警告并显示（与页面默认行为一致）
 * - 无权限时移除 DOM 元素
 */
import type { ObjectDirective, DirectiveBinding } from 'vue'
import { useAuthStore } from '@/stores/auth'

function evaluate(binding: DirectiveBinding): boolean {
  const { value, modifiers } = binding

  if (!value || (Array.isArray(value) && value.length === 0)) {
    console.warn('[v-permission] 未提供权限标识，元素将默认显示')
    return true
  }

  const authStore = useAuthStore()
  const perms = Array.isArray(value) ? value : [value]

  return modifiers.or
    ? authStore.hasAnyPermission(perms)
    : authStore.hasAllPermissions(perms)
}

export const permission: ObjectDirective = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    if (!evaluate(binding)) {
      el.parentNode?.removeChild(el)
    }
  },
  updated(el: HTMLElement, binding: DirectiveBinding) {
    if (binding.value !== binding.oldValue && !evaluate(binding)) {
      el.parentNode?.removeChild(el)
    }
  }
}

export default permission
