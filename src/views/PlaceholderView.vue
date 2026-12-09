<template>
  <div class="placeholder">
    <div class="cx-card box">
      <div class="ph-icon"><AppstoreOutlined /></div>
      <h2>{{ title }}</h2>
      <p class="lead">{{ domainLabel }} · 该业务域正在按限界上下文设计，尚未落地。</p>
      <div class="note">
        当前阶段：身份主数据域（IAM）已落地。本模块将按「领域模型 → 应用服务 → 接口 → 前端」的顺序渐进启用。
      </div>
      <a-button type="primary" @click="goBack">返回工作台</a-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AppstoreOutlined } from '@ant-design/icons-vue'
import { findMenuByPath } from '@/config/menu'
import { useTabsStore } from '@/stores/tabs'

const route = useRoute()
const router = useRouter()
const tabsStore = useTabsStore()

const title = computed(() => findMenuByPath(route.path).item?.label || '规划中模块')
const domainLabel = computed(() => findMenuByPath(route.path).top?.label || '业务域')

function goBack() {
  tabsStore.setActiveTab('/home')
  router.push('/home')
}
</script>

<style scoped>
.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 520px;
}
.box {
  max-width: 540px;
  padding: 56px 48px;
  text-align: center;
}
.ph-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 20px;
  border-radius: 14px;
  background: #e8f2ff;
  color: #1890ff;
  font-size: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.box h2 {
  margin: 0 0 12px;
  color: #101828;
  font-size: 22px;
}
.lead {
  margin: 0 0 20px;
  color: #475467;
  font-size: 14px;
  line-height: 1.7;
}
.note {
  margin-bottom: 28px;
  padding: 14px 16px;
  background: #f7f9fc;
  border-radius: 6px;
  color: #667085;
  font-size: 13px;
  line-height: 1.7;
  text-align: left;
}
</style>
