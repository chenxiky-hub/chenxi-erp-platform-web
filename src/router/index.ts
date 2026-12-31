import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { plannedMenus } from '@/config/menu'

/** 规划中业务域 → 占位页 */
const plannedRoutes: RouteRecordRaw[] = plannedMenus.map(({ item }) => ({
  path: item.path!,
  name: `Planned-${item.key}`,
  component: () => import('@/views/PlaceholderView.vue'),
  meta: { title: item.label }
}))

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/auth/callback',
    name: 'AuthCallback',
    component: () => import('@/views/AuthCallbackView.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layout/MainLayout.vue'),
    redirect: '/home',
    children: [
      {
        path: 'home',
        name: 'Home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: '工作台' }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/UsersView.vue'),
        meta: { title: '用户管理' }
      },
      {
        path: 'roles',
        name: 'Roles',
        component: () => import('@/views/RolesView.vue'),
        meta: { title: '角色管理' }
      },
      {
        path: 'menu',
        name: 'Menus',
        component: () => import('@/views/MenusView.vue'),
        meta: { title: '菜单管理' }
      },
      {
        path: 'approval',
        name: 'Approval',
        component: () => import('@/views/ApprovalView.vue'),
        meta: { title: '审批中心' }
      },
      {
        path: 'login-logs',
        name: 'LoginLogs',
        component: () => import('@/views/LoginLogsView.vue'),
        meta: { title: '登录日志' }
      },
      {
        path: 'products',
        name: 'Products',
        component: () => import('@/views/ProductsView.vue'),
        meta: { title: '商品管理' }
      },
      {
        path: 'masterdata',
        name: 'Masterdata',
        component: () => import('@/views/MasterdataView.vue'),
        meta: { title: '基础数据' }
      },
      {
        path: 'req',
        name: 'Requisition',
        component: () => import('@/views/ReqView.vue'),
        meta: { title: '备货需求' }
      },
      {
        path: 'pr',
        name: 'PurchaseRequest',
        component: () => import('@/views/PrView.vue'),
        meta: { title: '请购单' }
      },
      {
        path: 'po',
        name: 'Po',
        component: () => import('@/views/PoView.vue'),
        meta: { title: '采购单管理' }
      },
      {
        path: 'dict',
        name: 'Dicts',
        component: () => import('@/views/DictsView.vue'),
        meta: { title: '字典管理' }
      },
      {
        path: 'config',
        name: 'Configs',
        component: () => import('@/views/ConfigsView.vue'),
        meta: { title: '参数设置' }
      },
      {
        path: 'identities',
        name: 'Identities',
        component: () => import('@/views/IdentitiesView.vue'),
        meta: { title: '身份管理' }
      },
      {
        path: 'events',
        name: 'Events',
        component: () => import('@/views/EventsView.vue'),
        meta: { title: '领域事件' }
      },
      {
        path: 'partners',
        name: 'Partners',
        component: () => import('@/views/PartnersView.vue'),
        meta: { title: '供应商准入' }
      },
      {
        path: 'about',
        name: 'About',
        component: () => import('@/views/AboutView.vue'),
        meta: { title: '关于晨溪 ERP' }
      },
      {
        path: 'inventory',
        name: 'Inventory',
        component: () => import('@/views/InventoryView.vue'),
        meta: { title: '库存台账' }
      },
      {
        path: 'replenish',
        name: 'Replenish',
        component: () => import('@/views/ReplenishView.vue'),
        meta: { title: '备货需求' }
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/OrdersView.vue'),
        meta: { title: '订单管理' }
      },
      {
        path: 'outbound',
        name: 'Outbound',
        component: () => import('@/views/OutboundView.vue'),
        meta: { title: '出库单管理' }
      },
      {
        path: 'shipments',
        name: 'Shipments',
        component: () => import('@/views/ShipmentsView.vue'),
        meta: { title: '运单管理' }
      },
      {
        path: 'finance',
        name: 'Finance',
        component: () => import('@/views/FinanceView.vue'),
        meta: { title: '财务中心' }
      },
      {
        path: 'audit',
        name: 'Audit',
        component: () => import('@/views/AuditView.vue'),
        meta: { title: '审计中心' }
      },
      ...plannedRoutes
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const token = localStorage.getItem('cx_token')
  if (!to.meta.public && !token) {
    return { name: 'Login' }
  }
  if (to.name === 'Login' && token) {
    return { name: 'Home' }
  }
  return true
})

export default router
