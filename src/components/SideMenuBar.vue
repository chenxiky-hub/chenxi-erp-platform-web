<template>
  <div class="side-menu-bar">
    <div class="logo-container" title="晨溪 ERP 工作台" @click="goHome">
      <div class="logo">
        <CloudOutlined class="logo-icon" />
      </div>
    </div>

    <div class="menu-list">
      <a-tooltip
        v-for="item in menuConfig"
        :key="item.key"
        placement="right"
        :title="item.label"
        :mouse-enter-delay="0.3"
      >
        <div
          class="menu-item"
          :class="{ active: activeKey === item.key }"
          @click="handleClick(item)"
        >
          <component :is="item.icon" class="menu-icon" />
          <span class="menu-label">{{ item.label }}</span>
        </div>
      </a-tooltip>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { CloudOutlined } from '@ant-design/icons-vue'
import { menuConfig, type MenuItem } from '@/config/menu'
import { useMenuStore } from '@/stores/menu'
import { useTabsStore } from '@/stores/tabs'

const router = useRouter()
const menuStore = useMenuStore()
const tabsStore = useTabsStore()

const activeKey = computed(() => menuStore.activeFirstLevelMenuKey)

function goHome() {
  menuStore.setActiveFirstLevelMenu('home')
  menuStore.closeDrawer()
  tabsStore.openTab('/home', '工作台', 'home')
  router.push('/home')
}

function handleClick(item: MenuItem) {
  if (item.children?.length) {
    menuStore.handleFirstLevelClick(item.key)
    return
  }
  if (item.path) {
    menuStore.setActiveFirstLevelMenu(item.key)
    menuStore.closeDrawer()
    tabsStore.openTab(item.path, item.label, item.key)
    router.push(item.path)
  }
}
</script>

<style scoped>
.side-menu-bar {
  width: 100%;
  height: 100%;
  background: linear-gradient(180deg, #0b1019 0%, #0b111c 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.logo-container {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.logo {
  width: 36px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.3s;
}
.logo:hover {
  transform: scale(1.1);
}
.logo-icon {
  font-size: 28px;
  color: #1890ff;
  filter: drop-shadow(0 2px 4px rgba(24, 144, 255, 0.3));
}

.menu-list {
  flex: 1;
  min-height: 0;
  padding: 10px 0;
  overflow-y: auto;
  overflow-x: hidden;
}
.menu-list::-webkit-scrollbar {
  width: 3px;
}
.menu-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 999px;
}

.menu-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 62px;
  padding: 8px 0;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.65);
  transition: all 0.25s;
  position: relative;
}
.menu-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.95);
}
.menu-item.active {
  background: rgba(24, 144, 255, 0.16);
  color: #fff;
}
.menu-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 20%;
  height: 60%;
  width: 3px;
  border-radius: 0 2px 2px 0;
  background: #1890ff;
}

.menu-icon {
  font-size: 20px;
  margin-bottom: 4px;
}
.menu-label {
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
}
</style>
