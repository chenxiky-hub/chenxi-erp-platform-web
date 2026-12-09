<template>
  <div class="tabs-bar">
    <a-tabs
      :active-key="tabsStore.activeTabKey"
      type="editable-card"
      hide-add
      @change="handleChange"
      @edit="handleEdit"
    >
      <a-tab-pane
        v-for="tab in tabsStore.tabs"
        :key="tab.key"
        :closable="tab.closable"
        :tab="tab.label"
      />
    </a-tabs>
  </div>
</template>

<script setup lang="ts">
import { useTabsStore } from '@/stores/tabs'

const tabsStore = useTabsStore()

function handleChange(key: string) {
  tabsStore.setActiveTab(key)
}

/** editable-card 的关闭回调：remove 时传 key，add 不会出现（hide-add） */
function handleEdit(targetKey: string | MouseEvent, action: string) {
  if (action === 'remove' && typeof targetKey === 'string') {
    tabsStore.closeTab(targetKey)
  }
}
</script>

<style scoped>
.tabs-bar {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.tabs-bar :deep(.ant-tabs) {
  height: 100%;
}
.tabs-bar :deep(.ant-tabs-nav) {
  margin: 0;
  height: 100%;
}
.tabs-bar :deep(.ant-tabs-nav-wrap) {
  height: 100%;
}
.tabs-bar :deep(.ant-tabs-nav-list) {
  height: 100%;
}
.tabs-bar :deep(.ant-tabs-tab) {
  height: 42px;
  line-height: 42px;
  padding: 0 14px !important;
  margin: 0 !important;
  background: transparent;
  border: none;
  border-radius: 0;
  color: rgba(255, 255, 255, 0.75);
  font-size: 13px;
}
.tabs-bar :deep(.ant-tabs-tab:hover) {
  color: #fff;
}
.tabs-bar :deep(.ant-tabs-tab-active) {
  background: #ffffff;
}
.tabs-bar :deep(.ant-tabs-tab-active .ant-tabs-tab-btn) {
  color: #101828 !important;
}
.tabs-bar :deep(.ant-tabs-tab-btn) {
  color: inherit;
}
.tabs-bar :deep(.ant-tabs-tab-remove) {
  margin-left: 8px;
  color: #fff;
  font-size: 12px;
}
.tabs-bar :deep(.ant-tabs-tab-active .ant-tabs-tab-remove) {
  color: #667085;
}
.tabs-bar :deep(.ant-tabs-ink-bar) {
  display: none;
}
.tabs-bar :deep(.ant-tabs-nav-operations) {
  color: rgba(255, 255, 255, 0.75);
}
</style>
