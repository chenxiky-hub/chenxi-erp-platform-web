import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { menuConfig, type MenuItem } from '@/config/menu'

/**
 * 菜单状态：一级选中 + 抽屉二级菜单开合
 * - 对齐参考工作台的 drawer 模式
 */
export const useMenuStore = defineStore('menu', () => {
  const activeFirstLevelMenuKey = ref<string | null>('home')
  const drawerVisible = ref(false)
  const openKeys = ref<string[]>([])

  const currentFirstLevelMenu = computed<MenuItem | null>(
    () => menuConfig.find((m) => m.key === activeFirstLevelMenuKey.value) || null
  )
  const currentSubMenus = computed<MenuItem[]>(() => currentFirstLevelMenu.value?.children || [])

  function setActiveFirstLevelMenu(key: string | null) {
    activeFirstLevelMenuKey.value = key
  }

  /** 点击一级菜单：有子菜单则开抽屉，否则直接关抽屉 */
  function handleFirstLevelClick(key: string) {
    const menu = menuConfig.find((m) => m.key === key)
    const hasChildren = Boolean(menu?.children?.length)
    if (activeFirstLevelMenuKey.value === key && hasChildren) {
      drawerVisible.value = !drawerVisible.value
    } else {
      activeFirstLevelMenuKey.value = key
      drawerVisible.value = hasChildren
    }
    if (hasChildren) {
      openKeys.value = (menu?.children || []).filter((c) => c.children?.length).map((c) => c.key)
    }
  }

  function openDrawer() {
    drawerVisible.value = true
  }
  function closeDrawer() {
    drawerVisible.value = false
  }
  function updateOpenKeys(keys: string[]) {
    openKeys.value = keys
  }
  function resetMenuState() {
    activeFirstLevelMenuKey.value = 'home'
    drawerVisible.value = false
    openKeys.value = []
  }

  return {
    activeFirstLevelMenuKey,
    drawerVisible,
    openKeys,
    currentFirstLevelMenu,
    currentSubMenus,
    setActiveFirstLevelMenu,
    handleFirstLevelClick,
    openDrawer,
    closeDrawer,
    updateOpenKeys,
    resetMenuState
  }
})
