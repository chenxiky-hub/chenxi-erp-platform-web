<template>
  <div>
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>领域事件（Outbox 留痕）</span>
          <el-button size="small" @click="loadData" :loading="loading">刷新</el-button>
        </div>
      </template>
      <el-table :data="events" v-loading="loading" border stripe>
        <el-table-column prop="eventId" label="Event ID" width="200" />
        <el-table-column prop="aggregateId" label="聚合根 ID" width="180" />
        <el-table-column prop="payload" label="事件载荷" min-width="260" show-overflow-tooltip />
        <el-table-column prop="occurredAt" label="发生时间" width="220" />
      </el-table>
      <div class="tip">业务数据与领域事件在同一事务落库（Outbox 模式），由投递器异步发出。</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { listEvents } from '@/api/iam'
import type { DomainEvent } from '@/types/api'

const events = ref<DomainEvent[]>([])
const loading = ref(false)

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
.card-header { display: flex; justify-content: space-between; align-items: center; }
.tip { margin-top: 12px; font-size: 12px; color: #98a2b3; }
</style>
