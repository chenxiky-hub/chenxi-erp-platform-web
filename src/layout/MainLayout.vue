<template>
  <a-layout class="main-layout">
    <!-- 左侧一级图标栏 60px -->
    <div class="side-rail">
      <SideMenuBar />
    </div>

    <!-- 右侧区域 -->
    <a-layout class="right-layout">
      <!-- 顶部导航：页签 + 用户 -->
      <a-layout-header class="header">
        <TabsBar />
        <div class="header-right">
          <span class="tenant-tag">{{ authStore.identityId || '未登录' }}</span>
          <a-dropdown>
            <span class="user-trigger">
              <UserOutlined />
              <span>{{ authStore.displayName }}</span>
            </span>
            <template #overlay>
              <a-menu @click="handleUserMenu">
                <a-menu-item key="about">
                  <InfoCircleOutlined /> 关于晨溪 ERP
                </a-menu-item>
                <a-menu-divider />
                <a-menu-item key="logout">
                  <LogoutOutlined /> 退出登录
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </a-layout-header>

      <!-- 主内容区（含水印：晨溪科技 + 登录名） -->
      <a-layout-content class="content">
        <!-- 抽屉二级菜单 -->
        <SubMenuPanel />

        <a-watermark
          :key="authStore.displayName"
          class="watermark-wrap"
          :style="{ position: 'absolute', inset: 0 }"
          :content="watermarkContent"
          :gap="[160, 120]"
          :font="{ fontSize: 14, color: 'rgba(100, 116, 139, 0.14)' }"
        >
          <div class="page-container">
            <router-view v-slot="{ Component, route: current }">
              <keep-alive :max="15">
                <component :is="Component" :key="current.path" />
              </keep-alive>
            </router-view>
          </div>
        </a-watermark>
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<script setup lang="ts">
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { UserOutlined, LogoutOutlined, InfoCircleOutlined } from '@ant-design/icons-vue'
import { message } from 'ant-design-vue'
import SideMenuBar from '@/components/SideMenuBar.vue'
import SubMenuPanel from '@/components/SubMenuPanel.vue'
import TabsBar from '@/components/TabsBar.vue'
import { useAuthStore } from '@/stores/auth'
import { useTabsStore } from '@/stores/tabs'
import { useMenuStore } from '@/stores/menu'
import { findMenuByPath } from '@/config/menu'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const tabsStore = useTabsStore()
const menuStore = useMenuStore()

/** 水印两行：品牌 + 登录名，兼容旧登录态回退 identityId */
const watermarkContent = computed(() => ['晨溪科技', authStore.displayName])

/** 路由变化 → 同步页签 + 一级菜单高亮 */
watch(
  () => route.path,
  (path) => {
    const { top, item } = findMenuByPath(path)
    if (item) {
      tabsStore.openTab(path, item.label, top?.key)
    }
    if (top) menuStore.setActiveFirstLevelMenu(top.key)
  },
  { immediate: true }
)

/** 页签切换 → 导航到对应路由 */
watch(
  () => tabsStore.activeTabKey,
  (key) => {
    if (key && key !== route.path) {
      router.push(key)
    }
  }
)

/** 登录态失效兜底 */
onMounted(() => {
  if (!authStore.isLoggedIn) router.replace({ name: 'Login' })
})

function handleUserMenu({ key }: { key: string }) {
  if (key === 'logout') {
    authStore.logout()
    message.success('已退出登录')
    router.replace({ name: 'Login' })
  } else if (key === 'about') {
    menuStore.closeDrawer()
    tabsStore.openTab('/about', '关于晨溪 ERP', 'system')
    router.push('/about')
  }
}
</script>

<style scoped>
.main-layout {
  height: 100vh;
  width: 100vw;
  display: flex;
  flex-direction: row;
}

.side-rail {
  flex-shrink: 0;
  width: 60px;
  z-index: 50;
}

.right-layout {
  min-width: 0;
  background: #f5f5f5;
}

.header {
  height: 42px;
  line-height: 42px;
  padding: 0 16px 0 0;
  background: #252c38;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}
.tenant-tag {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  cursor: pointer;
  height: 30px;
}
.user-trigger:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}

.content {
  position: relative;
  padding: 0;
  overflow: hidden;
  background: #f5f5f5;
}

/* 水印容器定位由 :style 传入（组件内部 inline position:relative 会覆盖类样式） */
.watermark-wrap {
  width: 100%;
}
.page-container {
  height: 100%;
  padding: 16px 20px;
  overflow: auto;
}
</style>
