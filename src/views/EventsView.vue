<template>
  <div>
    <div class="cx-card">
      <div class="card-header">
        <span>领域事件（Outbox 留痕）</span>
        <a-button size="small" :loading="loading" @click="loadData">刷新</a-button>
      </div>
      <div class="table-wrap">
        <a-table :data-source="events" :loading="loading" :columns="columns" row-key="eventId" bordered size="middle" :pagination="false" scroll={{ x: 900 }}>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'payload'">
              <a-tooltip :title="record.payload">
                <span class="payload">{{ record.payload }}</span>
              </a-tooltip>
            </template>
          </template>
        </a-table>
      </div>
      <div class="tip">业务数据与领域事件在同一事务落库（Outbox 模式），由投递器异步发出。</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listEvents } from '@/api/iam'
import type { DomainEvent } from '@/types/api'

const events = ref<DomainEvent[]>([])
const loading = ref(false)

const columns = [
  { title: 'Event ID', dataIndex: 'eventId', key: 'eventId', width: 200 },
  { title: '聚合根 ID', dataIndex: 'aggregateId', key: 'aggregateId', width: 180 },
  { title: '事件载荷', dataIndex: 'payload', key: 'payload' },
  { title: '发生时间', dataIndex: 'occurredAt', key: 'occurredAt', width: 220 }
]

async function loadData() {
  loading.value = true
  try {
    events.value = await listEvents()
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  font-weight: 600;
  color: #101828;
  border-bottom: 1px solid #f0f2f5;
}
.table-wrap {
  padding: 8px 12px 0;
}
.payload {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
.tip {
  margin: 12px 16px 16px;
  font-size: 12px;
  color: #98a2b3;
}
</style>
