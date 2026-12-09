<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="brand">
        <span class="brand-name">晨溪 ERP</span>
        <span class="brand-sub">管理控制台</span>
      </div>
      <el-menu
        :default-active="route.path"
        router
        background-color="#1d2939"
        text-color="#d0d5dd"
        active-text-color="#ffffff"
      >
        <div class="menu-group">身份与权限 · 已落地</div>
        <el-menu-item index="/identities">
          <el-icon><User /></el-icon><span>身份管理</span>
        </el-menu-item>
        <el-menu-item index="/events">
          <el-icon><Bell /></el-icon><span>领域事件</span>
        </el-menu-item>
        <el-menu-item index="/partners">
          <el-icon><OfficeBuilding /></el-icon><span>供应商准入</span>
        </el-menu-item>

        <div class="menu-group">业务域 · 规划中</div>
        <el-menu-item v-for="item in plannedMenus" :key="item.name" disabled>
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.name }}</span>
          <span class="soon">规划中</span>
        </el-menu-item>

        <div class="menu-group">系统</div>
        <el-menu-item index="/about">
          <el-icon><InfoFilled /></el-icon><span>关于</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <span class="page-title">{{ route.meta.title || '晨溪 ERP' }}</span>
        <div class="header-right">
          <span class="identity-tag">{{ authStore.identityId || '未登录' }}</span>
          <el-button size="small" @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { User, Bell, OfficeBuilding, InfoFilled, ShoppingCart, Box, Van, Money } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const plannedMenus = [
  { name: '商品', icon: Box },
  { name: '交易', icon: ShoppingCart },
  { name: '履约', icon: Van },
  { name: '财务', icon: Money }
]

function handleLogout() {
  authStore.logout()
  router.push({ name: 'Login' })
}
</script>

<style scoped>
.layout { height: 100vh; }
.aside { background: #1d2939; overflow-y: auto; }
.brand { padding: 20px 16px; color: #fff; border-bottom: 1px solid #2d3748; }
.brand-name { display: block; font-size: 18px; font-weight: 600; }
.brand-sub { display: block; font-size: 12px; color: #98a2b3; margin-top: 4px; }
.menu-group { padding: 18px 16px 6px; font-size: 11px; color: #667085; letter-spacing: .5px; }
.header { display: flex; align-items: center; justify-content: space-between; background: #fff; border-bottom: 1px solid #e4e7ec; }
.page-title { font-size: 16px; font-weight: 600; color: #101828; }
.header-right { display: flex; align-items: center; gap: 12px; }
.identity-tag { font-size: 12px; color: #667085; }
.main { background: #f7f8fa; padding: 20px; }
.soon { margin-left: auto; font-size: 11px; color: #667085; }
:deep(.el-menu-item.is-disabled) { opacity: .5; }
</style>
