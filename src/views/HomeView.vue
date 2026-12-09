<template>
  <div class="home">
    <div class="hero">
      <div class="hero-text">
        <h2>晨溪 ERP · 工作台</h2>
        <p>按限界上下文拆分的跨境电商 ERP 底座，可组合、可渐进启用、AI 原生。</p>
        <div class="hero-meta">
          <span class="tag">第一阶段 · 身份主数据域已落地</span>
          <span class="tag muted-tag">商品 / 交易 / 履约 / 采购 / 库存 / 财务 / 数据 规划中</span>
        </div>
      </div>
      <div class="hero-badge">CX</div>
    </div>

    <a-row :gutter="16" class="stats">
      <a-col v-for="s in stats" :key="s.key" :xs="24" :sm="12" :md="6">
        <div class="stat-card">
          <div class="stat-icon" :style="{ background: s.color }">
            <component :is="s.icon" />
          </div>
          <div class="stat-info">
            <div class="stat-title">{{ s.title }}</div>
            <div class="stat-value">{{ s.value }}</div>
          </div>
        </div>
      </a-col>
    </a-row>

    <a-row :gutter="16">
      <a-col :xs="24" :md="14">
        <div class="cx-card panel">
          <div class="panel-header">
            <span>领域建设进度</span>
            <span class="panel-sub">按限界上下文</span>
          </div>
          <div class="domain-list">
            <div v-for="d in domains" :key="d.name" class="domain-row">
              <div class="domain-name">{{ d.name }}</div>
              <div class="domain-bar">
                <div class="domain-bar-fill" :style="{ width: d.percent + '%', background: d.color }" />
              </div>
              <div class="domain-status" :class="{ done: d.done }">{{ d.status }}</div>
            </div>
          </div>
        </div>
      </a-col>
      <a-col :xs="24" :md="10">
        <div class="cx-card panel">
          <div class="panel-header"><span>快速入口</span></div>
          <div class="quick-list">
            <div v-for="q in quickLinks" :key="q.path" class="quick-item" @click="go(q.path)">
              <component :is="q.icon" class="quick-icon" />
              <span>{{ q.label }}</span>
              <RightOutlined class="quick-arrow" />
            </div>
          </div>
        </div>
      </a-col>
    </a-row>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  SafetyCertificateOutlined,
  AppstoreOutlined,
  RightOutlined,
  BellOutlined,
  TeamOutlined,
  CheckCircleOutlined
} from '@ant-design/icons-vue'
import { useTabsStore } from '@/stores/tabs'
import { findMenuByPath } from '@/config/menu'

const router = useRouter()
const tabsStore = useTabsStore()

const stats = [
  { key: 'iam', title: '已落地领域', value: '1', color: '#1890ff', icon: SafetyCertificateOutlined },
  { key: 'plan', title: '规划中领域', value: '8', color: '#52c41a', icon: AppstoreOutlined },
  { key: 'event', title: '事件留痕', value: 'Outbox', color: '#722ed1', icon: BellOutlined },
  { key: 'auth', title: '授权模式', value: '五维', color: '#fa8c16', icon: CheckCircleOutlined }
]

const domains = [
  { name: '身份主数据域', percent: 100, status: '已落地', done: true, color: '#52c41a' },
  { name: '商品域', percent: 25, status: '规划中', done: false, color: '#1890ff' },
  { name: '交易域', percent: 10, status: '规划中', done: false, color: '#1890ff' },
  { name: '履约域', percent: 10, status: '规划中', done: false, color: '#1890ff' },
  { name: '采购域', percent: 15, status: '规划中', done: false, color: '#1890ff' },
  { name: '库存域', percent: 10, status: '规划中', done: false, color: '#1890ff' },
  { name: '财务域', percent: 5, status: '规划中', done: false, color: '#1890ff' }
]

const quickLinks = [
  { path: '/identities', label: '身份管理', icon: TeamOutlined },
  { path: '/events', label: '领域事件', icon: BellOutlined },
  { path: '/partners', label: '供应商准入', icon: SafetyCertificateOutlined },
  { path: '/about', label: '关于晨溪 ERP', icon: AppstoreOutlined }
]

function go(path: string) {
  const { top, item } = findMenuByPath(path)
  tabsStore.openTab(path, item?.label || path, top?.key)
  router.push(path)
}
</script>

<style scoped>
.home {
  width: 100%;
}
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px;
  background: linear-gradient(120deg, #0b1019 0%, #1d3a5f 100%);
  border-radius: 8px;
  color: #fff;
  margin-bottom: 16px;
}
.hero h2 {
  margin: 0 0 8px;
  font-size: 22px;
}
.hero p {
  margin: 0 0 14px;
  color: rgba(255, 255, 255, 0.78);
  font-size: 13px;
}
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tag {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 10px;
  background: rgba(24, 144, 255, 0.25);
  border: 1px solid rgba(24, 144, 255, 0.45);
}
.muted-tag {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.7);
}
.hero-badge {
  font-size: 48px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.14);
  letter-spacing: -2px;
}

.stats {
  margin-bottom: 16px;
}
.stat-card {
  background: #fff;
  border: 1px solid #e8edf3;
  border-radius: 6px;
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  height: 88px;
}
.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  color: #fff;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-title {
  font-size: 12px;
  color: #667085;
}
.stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #101828;
  margin-top: 2px;
}

.panel {
  padding: 16px 20px;
  min-height: 260px;
}
.panel-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font-size: 15px;
  font-weight: 600;
  color: #101828;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f2f5;
}
.panel-sub {
  font-size: 12px;
  font-weight: 400;
  color: #98a2b3;
}
.domain-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}
.domain-name {
  width: 104px;
  flex-shrink: 0;
  font-size: 13px;
  color: #344054;
}
.domain-bar {
  flex: 1;
  height: 8px;
  background: #f0f2f5;
  border-radius: 4px;
  overflow: hidden;
}
.domain-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s;
}
.domain-status {
  width: 52px;
  text-align: right;
  font-size: 12px;
  color: #98a2b3;
}
.domain-status.done {
  color: #52c41a;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  color: #344054;
  transition: all 0.2s;
}
.quick-item:hover {
  background: #f5f8ff;
  color: #1890ff;
}
.quick-icon {
  font-size: 16px;
  color: #1890ff;
}
.quick-arrow {
  margin-left: auto;
  font-size: 11px;
  color: #c0c6d0;
}
</style>
