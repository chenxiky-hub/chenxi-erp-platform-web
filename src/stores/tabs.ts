import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface TabItem {
  /** 唯一 key，等于路由 path */
  key: string
  label: string
  path: string
  /** 首页不可关闭 */
  closable: boolean
  /** 所属一级菜单 key */
  topKey?: string
}

/**
 * 页签状态：对齐参考工作台的多页签行为
 * - 首页固定不可关闭
 * - 同一 path 只开一个页签
 */
export const useTabsStore = defineStore('tabs', () => {
  const tabs = ref<TabItem[]>([
    { key: '/home', label: '工作台', path: '/home', closable: false, topKey: 'home' }
  ])
  const activeTabKey = ref<string>('/home')

  const activeTab = computed(() => tabs.value.find((t) => t.key === activeTabKey.value) || null)

  function openTab(path: string, label: string, topKey?: string) {
    if (!tabs.value.some((t) => t.key === path)) {
      tabs.value.push({ key: path, label, path, closable: path !== '/home', topKey })
    }
    activeTabKey.value = path
  }

  function setActiveTab(key: string) {
    if (tabs.value.some((t) => t.key === key)) activeTabKey.value = key
  }

  function closeTab(key: string) {
    const idx = tabs.value.findIndex((t) => t.key === key)
    if (idx === -1 || !tabs.value[idx].closable) return
    tabs.value.splice(idx, 1)
    if (activeTabKey.value === key) {
      const fallback = tabs.value[Math.max(0, idx - 1)] || tabs.value[0]
      if (fallback) activeTabKey.value = fallback.key
    }
  }

  function closeOthers(key: string) {
    tabs.value = tabs.value.filter((t) => !t.closable || t.key === key)
    activeTabKey.value = key
  }

  function closeAll() {
    tabs.value = tabs.value.filter((t) => !t.closable)
    activeTabKey.value = '/home'
  }

  return { tabs, activeTabKey, activeTab, openTab, setActiveTab, closeTab, closeOthers, closeAll }
})
