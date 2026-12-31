<template>
  <div class="page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">库存台账</h2>
          <p class="subtitle">四口径唯一主权：可用 / 在途 / 占用 / 锁定 · SKU × 仓库 · 幂等扣减</p>
        </div>
      </div>

      <div class="search-bar">
        <a-input-search v-model:value="query.skuCode" placeholder="SKU 编码" style="width: 160px" allow-clear @search="load" />
        <a-select v-model:value="query.warehouseId" placeholder="仓库" style="width: 140px" allow-clear @change="load">
          <a-select-option v-for="w in warehouses" :key="w" :value="w">{{ w }}</a-select-option>
        </a-select>
        <a-button v-permission="'inventory:stock:add'" type="primary" size="small" @click="createOpen = true">建库存记录</a-button>
      </div>

      <a-table :columns="columns" :data-source="rows" :loading="loading" row-key="itemId"
        :pagination="{ pageSize: 10, total, onChange: (p: number) => { query.pageNum = p; load() } }" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'skuCode'">
            <code class="kv">{{ record.skuCode }}</code>
          </template>
          <template v-else-if="column.key === 'quotas'">
            <span class="quota q-avail">可用 {{ record.qtyAvailable }}</span>
            <span class="quota q-in">在途 {{ record.qtyInbound }}</span>
            <span class="quota q-occ">占用 {{ record.qtyOccupied }}</span>
            <span class="quota q-lock">锁定 {{ record.qtyLocked }}</span>
          </template>
          <template v-else-if="column.key === 'reorder'">
            <a-tag v-if="record.qtyAvailable <= record.reorderPoint" color="red">低水位 {{ record.qtyAvailable }}/{{ record.reorderPoint }}</a-tag>
            <span v-else>{{ record.reorderPoint }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'warning'"
              :text="record.status === 'ACTIVE' ? '正常' : '冻结'" />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space size="small">
              <a-button v-permission="'inventory:stock:edit'" type="link" size="small" @click="openMove('inbound', record)">入库</a-button>
              <a-button v-permission="'inventory:stock:edit'" type="link" size="small" @click="openMove('occupy', record)">占用</a-button>
              <a-button v-permission="'inventory:stock:edit'" type="link" size="small" @click="openMove('outbound', record)">出库</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 建档 -->
    <a-modal v-model:open="createOpen" title="建库存记录（SKU × 仓库）" @ok="submitCreate" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="SKU" required><a-input v-model:value="createForm.skuCode" placeholder="SKU-A" /></a-form-item>
        <a-form-item label="仓库" required>
          <a-select v-model:value="createForm.warehouseId">
            <a-select-option v-for="w in warehouses" :key="w" :value="w">{{ w }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="再订货点"><a-input-number v-model:value="createForm.reorderPoint" :min="0" style="width: 100%" /></a-form-item>
      </a-form>
    </a-modal>

    <!-- 口径变更 -->
    <a-modal v-model:open="moveOpen" :title="moveTitle" @ok="submitMove" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="SKU"><code class="kv">{{ moveForm.skuCode }}</code></a-form-item>
        <a-form-item label="仓库"><code class="kv">{{ moveForm.warehouseId }}</code></a-form-item>
        <a-form-item label="数量" required><a-input-number v-model:value="moveForm.qty" :min="1" style="width: 100%" /></a-form-item>
        <a-form-item label="关联单号（幂等键）">
          <a-input v-model:value="moveForm.refId" :placeholder="`如 ${moveKind === 'occupy' ? 'SO-1' : 'PO-1'}`" />
        </a-form-item>
        <a-alert v-if="moveKind === 'outbound'" type="warning" show-icon
          message="出库只能扣占用（先占用后出库）——库存域红线" />
        <a-alert v-else-if="moveKind === 'occupy'" type="info" show-icon
          message="占用：可用 → 占用（订单分配）；总量不变" />
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { listStock, createStock, stockInbound, stockOccupy, stockOutbound, type StockItemView } from '@/api/domains'

const warehouses = ['wh-01', 'wh-02', 'wh-03']

const columns = [
  { title: 'SKU', key: 'skuCode', width: 120 },
  { title: '仓库', dataIndex: 'warehouseId', width: 80 },
  { title: '四口径', key: 'quotas' },
  { title: '再订货点', key: 'reorder', width: 110 },
  { title: '状态', key: 'status', width: 80 },
  { title: '操作', key: 'action', width: 150 }
]

const rows = ref<StockItemView[]>([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ pageNum: 1, skuCode: '', warehouseId: undefined as string | undefined })

async function load() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: 10 }
    if (query.skuCode?.trim()) params.skuCode = query.skuCode.trim()
    if (query.warehouseId) params.warehouseId = query.warehouseId
    const r = await listStock(params)
    rows.value = r.rows
    total.value = r.total
  } catch (e: any) {
    message.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const submitting = ref(false)
const createOpen = ref(false)
const createForm = reactive({ skuCode: '', warehouseId: 'wh-01', reorderPoint: 0 })

async function submitCreate() {
  if (!createForm.skuCode.trim()) { message.warning('请填写 SKU'); return }
  submitting.value = true
  try {
    await createStock({ ...createForm, skuCode: createForm.skuCode.trim() })
    message.success('库存记录已创建')
    createOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '创建失败') } finally { submitting.value = false }
}

const moveOpen = ref(false)
const moveKind = ref<'inbound' | 'occupy' | 'outbound'>('inbound')
const moveForm = reactive({ skuCode: '', warehouseId: '', qty: 1, refId: '' })
const moveTitle = computed(() =>
  moveKind.value === 'inbound' ? '入库（采购到货 / 退货）'
  : moveKind.value === 'occupy' ? '占用（订单分配）' : '出库（占用转出）')

function openMove(kind: 'inbound' | 'occupy' | 'outbound', record: StockItemView) {
  moveKind.value = kind
  moveForm.skuCode = record.skuCode
  moveForm.warehouseId = record.warehouseId
  moveForm.qty = 1
  moveForm.refId = ''
  moveOpen.value = true
}

async function submitMove() {
  if (moveForm.qty <= 0) { message.warning('数量必须为正'); return }
  submitting.value = true
  try {
    const body = {
      skuCode: moveForm.skuCode,
      warehouseId: moveForm.warehouseId,
      qty: moveForm.qty,
      refType: 'MANUAL',
      refId: moveForm.refId || `M-${Date.now()}`
    }
    const fn = moveKind.value === 'inbound' ? stockInbound
      : moveKind.value === 'occupy' ? stockOccupy : stockOutbound
    await fn(body)
    message.success('操作成功')
    moveOpen.value = false
    await load()
  } catch (e: any) { message.error(e?.message || '操作失败') } finally { submitting.value = false }
}

onMounted(load)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.quota { display: inline-block; margin-right: 8px; font-size: 12px; padding: 1px 8px; border-radius: 10px; }
.q-avail { background: #e6f7e6; color: #237804; }
.q-in { background: #e6f4ff; color: #0958d9; }
.q-occ { background: #fff7e6; color: #d46b08; }
.q-lock { background: #fff1f0; color: #cf1322; }
</style>
