import type { Component } from 'vue'
import {
  HomeOutlined,
  SafetyCertificateOutlined,
  AppstoreOutlined,
  ShoppingCartOutlined,
  CarOutlined,
  ShoppingOutlined,
  DatabaseOutlined,
  WalletOutlined,
  BarChartOutlined,
  SettingOutlined
} from '@ant-design/icons-vue'

/** 菜单项：一级带图标，二级带路由；planned 表示业务域尚未落地 */
export interface MenuItem {
  key: string
  label: string
  icon?: Component
  path?: string
  planned?: boolean
  desc?: string
  children?: MenuItem[]
}

/**
 * 晨溪 ERP 菜单树
 * - 结构对齐参考工作台：一级领域图标 + 抽屉二级菜单
 * - 身份主数据域已落地，其余按限界上下文规划
 */
export const menuConfig: MenuItem[] = [
  {
    key: 'home',
    label: '工作台',
    icon: HomeOutlined,
    path: '/home'
  },
  {
    key: 'iam',
    label: '系统管理',
    icon: SafetyCertificateOutlined,
    children: [
      { key: 'users', label: '用户管理', path: '/users', desc: '账号 / 登录方式 / 角色分配' },
      { key: 'roles', label: '角色管理', path: '/roles', desc: 'RBAC 角色 / 菜单授权 / 用户分配' },
      { key: 'menu', label: '菜单管理', path: '/menu', desc: '目录 / 菜单 / 按钮权限节点' },
      { key: 'approval', label: '审批中心', path: '/approval', desc: '公共审批流 / 金额分档 / 我的待办' },
      { key: 'login-logs', label: '登录日志', path: '/login-logs', desc: '登录留痕 / 安全审计' },
      { key: 'identities', label: '身份管理', path: '/identities', desc: '统一身份与授权' },
      { key: 'events', label: '领域事件', path: '/events', desc: 'Outbox 事件留痕' },
      { key: 'partners', label: '供应商准入', path: '/partners', desc: '审批联动授权' }
    ]
  },
  {
    key: 'settings',
    label: '系统设置',
    icon: SettingOutlined,
    children: [
      { key: 'dict', label: '字典管理', path: '/dict', desc: '前端下拉统一口径' },
      { key: 'config', label: '参数设置', path: '/config', desc: '系统 key-value 配置' }
    ]
  },
  {
    key: 'product',
    label: '商品管理',
    icon: AppstoreOutlined,
    children: [
      { key: 'products', label: '商品管理', path: '/products', desc: '建品/立项/核验/可刊登' },
      { key: 'masterdata', label: '基础数据', path: '/masterdata', desc: '店铺/平台映射/币种' }
    ]
  },
  {
    key: 'procurement',
    label: '采购管理',
    icon: ShoppingCartOutlined,
    children: [
      { key: 'req', label: '备货需求', path: '/req', desc: '补货计划 · 审批 · 生成请购单' },
      { key: 'pr', label: '请购单(跟单)', path: '/pr', desc: '跟单核价 · 下推拆 PO' },
      { key: 'po', label: '采购单管理', path: '/po', desc: '审批/下推(交期)/盖章/质检收货/结算' }
    ]
  },
  {
    key: 'product',
    label: '商品',
    icon: AppstoreOutlined,
    children: [
      { key: 'spu', label: 'SPU 管理', path: '/product/spu', planned: true },
      { key: 'sku', label: 'SKU 管理', path: '/product/sku', planned: true },
      { key: 'category', label: '类目管理', path: '/product/category', planned: true },
      { key: 'attribute', label: '属性管理', path: '/product/attribute', planned: true }
    ]
  },
  {
    key: 'trade',
    label: '交易',
    icon: ShoppingCartOutlined,
    children: [
      { key: 'order', label: '订单管理', path: '/trade/order', planned: true },
      { key: 'listing', label: '刊登管理', path: '/trade/listing', planned: true },
      { key: 'aftersale', label: '售后管理', path: '/trade/aftersale', planned: true }
    ]
  },
  {
    key: 'fulfillment',
    label: '履约',
    icon: CarOutlined,
    children: [
      { key: 'shipment', label: '发货管理', path: '/fulfillment/shipment', planned: true },
      { key: 'tracking', label: '物流跟踪', path: '/fulfillment/tracking', planned: true },
      { key: 'warehouse', label: '海外仓', path: '/fulfillment/warehouse', planned: true }
    ]
  },
  {
    key: 'procurement',
    label: '采购',
    icon: ShoppingOutlined,
    children: [
      { key: 'purchase-order', label: '采购单', path: '/procurement/order', planned: true },
      { key: 'supplier', label: '供应商管理', path: '/procurement/supplier', planned: true },
      { key: 'inquiry', label: '询价报价', path: '/procurement/inquiry', planned: true }
    ]
  },
  {
    key: 'inventory',
    label: '库存',
    icon: DatabaseOutlined,
    children: [
      { key: 'ledger', label: '库存台账', path: '/inventory/ledger', planned: true },
      { key: 'movement', label: '出入库', path: '/inventory/movement', planned: true },
      { key: 'stocktake', label: '盘点', path: '/inventory/stocktake', planned: true }
    ]
  },
  {
    key: 'finance',
    label: '财务',
    icon: WalletOutlined,
    children: [
      { key: 'cost', label: '成本计量', path: '/finance/cost', planned: true },
      { key: 'settlement', label: '结算管理', path: '/finance/settlement', planned: true },
      { key: 'reconciliation', label: '对账', path: '/finance/reconciliation', planned: true }
    ]
  },
  {
    key: 'analytics',
    label: '数据',
    icon: BarChartOutlined,
    children: [
      { key: 'dashboard', label: '经营看板', path: '/analytics/dashboard', planned: true },
      { key: 'sales', label: '销售分析', path: '/analytics/sales', planned: true }
    ]
  },
  {
    key: 'system',
    label: '系统',
    icon: SettingOutlined,
    children: [
      { key: 'about', label: '关于晨溪 ERP', path: '/about' }
    ]
  }
]

/** 通过路由路径反查一级 / 二级菜单 */
export function findMenuByPath(path: string): { top: MenuItem | null; item: MenuItem | null } {
  for (const top of menuConfig) {
    if (top.path === path) return { top, item: top }
    const hit = top.children?.find((child) => child.path === path)
    if (hit) return { top, item: hit }
  }
  return { top: null, item: null }
}

/** 所有规划中的二级菜单，用于批量生成占位路由 */
export const plannedMenus: Array<{ top: MenuItem; item: MenuItem }> = menuConfig.flatMap((top) =>
  (top.children || [])
    .filter((child) => child.planned && child.path)
    .map((item) => ({ top, item }))
)
