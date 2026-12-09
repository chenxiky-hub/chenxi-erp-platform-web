<template>
  <div v-show="menuStore.drawerVisible" class="submenu-panel">
    <div class="submenu-header">
      <span>{{ menuStore.currentFirstLevelMenu?.label || '菜单' }}</span>
      <CloseOutlined class="submenu-close" @click="menuStore.closeDrawer()" />
    </div>
    <div class="submenu-body">
      <div
        v-for="item in menuStore.currentSubMenus"
        :key="item.key"
        class="submenu-item"
        :class="{ active: route.path === item.path }"
        @click="handleClick(item)"
      >
        <span class="submenu-label">{{ item.label }}</span>
        <span v-if="item.planned" class="submenu-badge">规划中</span>
        <RightOutlined v-else class="submenu-arrow" />
      </div>
      <div v-if="!menuStore.currentSubMenus.length" class="submenu-empty">暂无菜单</div>
    </div>
    <div class="submenu-footer">晨溪 ERP · 可组合 ERP 底座</div>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { CloseOutlined, RightOutlined } from '@ant-design/icons-vue'
import type { MenuItem } from '@/config/menu'
import { useMenuStore } from '@/stores/menu'
import { useTabsStore } from '@/stores/tabs'
import { findMenuByPath } from '@/config/menu'

const route = useRoute()
const router = useRouter()
const menuStore = useMenuStore()
const tabsStore = useTabsStore()

function handleClick(item: MenuItem) {
  if (!item.path) return
  const { top } = findMenuByPath(item.path)
  tabsStore.openTab(item.path, item.label, top?.key)
  router.push(item.path)
  menuStore.closeDrawer()
}
</script>

<style scoped>
.submenu-panel {
  position: absolute;
  /* 侧栏已在 content 之外，抽屉贴 content 左缘即可 */
  left: 0;
  top: 0;
  bottom: 0;
  width: 200px;
  z-index: 40;
  background: #ffffff;
  border-right: 1px solid #e8edf3;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
}

.submenu-header {
  height: 56px;
  flex-shrink: 0;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 15px;
  font-weight: 600;
  color: #101828;
  border-bottom: 1px solid #f0f2f5;
}
.submenu-close {
  font-size: 14px;
  color: #98a2b3;
  cursor: pointer;
}
.submenu-close:hover {
  color: #1890ff;
}

.submenu-body {
  flex: 1;
  min-height: 0;
  padding: 8px 0;
  overflow-y: auto;
}
.submenu-item {
  height: 42px;
  margin: 2px 8px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #475467;
  transition: all 0.2s;
}
.submenu-item:hover {
  background: #f5f8ff;
  color: #1890ff;
}
.submenu-item.active {
  background: #e8f2ff;
  color: #1890ff;
  font-weight: 600;
}
.submenu-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.submenu-badge {
  font-size: 10px;
  color: #98a2b3;
  border: 1px solid #e4e7ec;
  border-radius: 3px;
  padding: 0 4px;
  line-height: 16px;
}
.submenu-arrow {
  font-size: 11px;
  color: #c0c6d0;
}
.submenu-empty {
  padding: 20px;
  text-align: center;
  color: #98a2b3;
  font-size: 12px;
}

.submenu-footer {
  flex-shrink: 0;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #b0b7c3;
  border-top: 1px solid #f0f2f5;
}
</style>
