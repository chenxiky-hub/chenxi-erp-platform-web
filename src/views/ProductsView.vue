<template>
  <div class="products-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">商品管理</h2>
          <p class="subtitle">建品 → 立项 → 规格核验 → 可刊登 · pdmGoodsCode 唯一身份</p>
        </div>
        <a-space wrap>
          <a-button @click="loadProducts" :loading="loading"><template #icon><ReloadOutlined /></template>刷新</a-button>
          <a-button v-permission="'product:goods:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>建品
          </a-button>
        </a-space>
      </div>

      <div class="search-bar">
        <a-select v-model:value="query.status" placeholder="状态" style="width: 130px" allow-clear @change="onSearch">
          <a-select-option v-for="s in statusOptions" :key="s.value" :value="s.value">{{ s.label }}</a-select-option>
        </a-select>
        <a-input-search
          v-model:value="query.keyword"
          placeholder="搜索编码 / 名称 / 类目"
          style="width: 260px"
          allow-clear
          @search="onSearch"
        />
        <span class="total-hint">共 {{ total }} 个</span>
      </div>

      <a-table
        :columns="columns"
        :data-source="products"
        :loading="loading"
        row-key="productId"
        :pagination="{
          current: query.pageNum,
          pageSize: query.pageSize,
          total,
          showTotal: (t: number) => `共 ${t} 条`,
          onChange: (p: number, s: number) => { query.pageNum = p; query.pageSize = s; loadProducts() }
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'pdmGoodsCode'">
            <a class="code-cell" @click="openDetail(record)">{{ record.pdmGoodsCode }}</a>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'attributes'">
            <a-tag v-for="(v, k) in Object.entries(record.attributes || {}).slice(0, 3)" :key="k" color="blue">
              {{ k }}:{{ v }}
            </a-tag>
            <span v-if="Object.keys(record.attributes || {}).length === 0" class="muted">—</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space>
              <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
              <a-button v-if="record.status === 'CREATED'" v-permission="'product:goods:edit'" type="link" size="small" @click="doAction(record, 'start-project', '立项')">立项</a-button>
              <a-button v-if="record.status === 'PROJECT'" v-permission="'product:goods:edit'" type="link" size="small" @click="doAction(record, 'verify-true', '核验通过')">核验通过</a-button>
              <a-button v-if="record.status === 'PROJECT'" v-permission="'product:goods:edit'" type="link" size="small" danger @click="doAction(record, 'verify-false', '核验驳回')">驳回</a-button>
              <a-button v-if="record.status === 'VERIFIED'" v-permission="'product:goods:edit'" type="link" size="small" @click="doAction(record, 'mark-listable', '标记可刊登')">可刊登</a-button>
              <a-button v-if="record.status === 'REJECTED'" v-permission="'product:goods:edit'" type="link" size="small" @click="doAction(record, 'reopen', '重新完善')">重新完善</a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 详情抽屉 -->
    <a-drawer v-model:open="detailOpen" :title="detailProduct?.pdmGoodsCode || '商品详情'" width="560" destroy-on-close>
      <template v-if="detailProduct">
        <a-descriptions title="基础信息" :column="2" size="small" bordered class="detail-section">
          <a-descriptions-item label="名称" :span="2">{{ detailProduct.name }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-tag :color="statusColor(detailProduct.status)">{{ statusLabel(detailProduct.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="类目">{{ detailProduct.category || '—' }}</a-descriptions-item>
          <a-descriptions-item label="计量单位">{{ detailProduct.uom }}</a-descriptions-item>
          <a-descriptions-item label="质检标准">{{ detailProduct.qcStandard || '—' }}</a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ detailProduct.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <div class="detail-section">
          <h4 class="section-title">属性（{{ Object.keys(detailProduct.attributes || {}).length }}）</h4>
          <a-descriptions :column="1" size="small" bordered>
            <a-descriptions-item v-for="(v, k) in detailProduct.attributes" :key="k" :label="String(k)">
              {{ v }}
            </a-descriptions-item>
          </a-descriptions>
          <a-empty v-if="Object.keys(detailProduct.attributes || {}).length === 0" description="无属性" :image-style="{ height: '40px' }" />
        </div>
      </template>
    </a-drawer>

    <!-- 建品 -->
    <a-modal v-model:open="createOpen" title="建品" @ok="submitCreate" :confirm-loading="submitting" width="560px" destroy-on-close>
      <a-form layout="vertical" :model="createForm">
        <a-form-item label="商品名" required><a-input v-model:value="createForm.name" placeholder="如：蓝牙耳机 X1" /></a-form-item>
        <a-form-item label="类目"><a-input v-model:value="createForm.category" placeholder="如：3C/音频" /></a-form-item>
        <a-form-item label="计量单位"><a-input v-model:value="createForm.uom" placeholder="默认 PCS" /></a-form-item>
        <a-form-item label="质检标准"><a-input v-model:value="createForm.qcStandard" placeholder="如：外观全检+功能抽检（选填）" /></a-form-item>
        <a-form-item label="属性（key=value，每行一条）">
          <a-textarea v-model:value="attributesText" :rows="3" placeholder="color=黑色&#10;voltage=5V" />
        </a-form-item>
        <a-form-item label="备注"><a-input v-model:value="createForm.remark" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons-vue'
import {
  listProducts, getProduct, createProduct, startProject, verifyProduct, markListable, reopenProduct
} from '@/api/product'
import type { ProductView } from '@/api/product'

const statusOptions = [
  { value: 'CREATED', label: '已建品' },
  { value: 'PROJECT', label: '立项中' },
  { value: 'VERIFIED', label: '已核验' },
  { value: 'LISTABLE', label: '可刊登' },
  { value: 'LISTED', label: '已上架' },
  { value: 'REJECTED', label: '核验驳回' },
  { value: 'ARCHIVED', label: '已归档' }
]

const columns = [
  { title: 'PDM 编码', key: 'pdmGoodsCode', width: 150 },
  { title: '名称', dataIndex: 'name', width: 180, ellipsis: true },
  { title: '类目', dataIndex: 'category', width: 110, ellipsis: true },
  { title: '属性', key: 'attributes', ellipsis: true },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 300 }
]

const products = ref<ProductView[]>([])
const total = ref(0)
const loading = ref(false)
const submitting = ref(false)

const query = reactive({
  pageNum: 1, pageSize: 20,
  status: undefined as string | undefined, keyword: ''
})

async function loadProducts() {
  loading.value = true
  try {
    const params: Record<string, any> = { pageNum: query.pageNum, pageSize: query.pageSize }
    if (query.status) params.status = query.status
    if (query.keyword?.trim()) params.keyword = query.keyword.trim()
    const result = await listProducts(params)
    products.value = result.rows
    total.value = result.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  query.pageNum = 1
  loadProducts()
}

// ===== 详情 =====
const detailOpen = ref(false)
const detailProduct = ref<ProductView | null>(null)

async function openDetail(record: ProductView) {
  try {
    detailProduct.value = await getProduct(record.productId)
    detailOpen.value = true
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载详情失败')
  }
}

// ===== 状态流转 =====
async function doAction(record: ProductView, action: string, label: string) {
  try {
    let p: ProductView
    if (action === 'start-project') p = await startProject(record.productId)
    else if (action === 'verify-true') p = await verifyProduct(record.productId, true)
    else if (action === 'verify-false') p = await verifyProduct(record.productId, false)
    else if (action === 'mark-listable') p = await markListable(record.productId)
    else p = await reopenProduct(record.productId)
    message.success(`${label}完成：${p.status}`)
    await loadProducts()
    if (detailOpen.value && detailProduct.value) {
      detailProduct.value = await getProduct(record.productId)
    }
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '操作失败')
  }
}

// ===== 建品 =====
const createOpen = ref(false)
const createForm = reactive({ name: '', category: '', uom: 'PCS', qcStandard: '', remark: '' })
const attributesText = ref('')

function openCreate() {
  Object.assign(createForm, { name: '', category: '', uom: 'PCS', qcStandard: '', remark: '' })
  attributesText.value = ''
  createOpen.value = true
}

async function submitCreate() {
  if (!createForm.name.trim()) {
    message.warning('请填写商品名')
    return
  }
  // 解析属性文本
  const attributes: Record<string, string> = {}
  for (const line of attributesText.value.split('\n')) {
    const idx = line.indexOf('=')
    if (idx > 0) {
      attributes[line.slice(0, idx).trim()] = line.slice(idx + 1).trim()
    }
  }
  submitting.value = true
  try {
    const p = await createProduct({
      name: createForm.name.trim(),
      category: createForm.category || undefined,
      uom: createForm.uom || undefined,
      qcStandard: createForm.qcStandard || undefined,
      remark: createForm.remark || undefined,
      attributes: Object.keys(attributes).length ? attributes : undefined
    })
    message.success(`建品成功：${p.pdmGoodsCode}`)
    createOpen.value = false
    await loadProducts()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '创建失败')
  } finally {
    submitting.value = false
  }
}

function statusLabel(s: string) {
  return statusOptions.find(o => o.value === s)?.label || s
}

function statusColor(s: string) {
  const map: Record<string, string> = {
    CREATED: 'default', PROJECT: 'processing', VERIFIED: 'cyan',
    LISTABLE: 'blue', LISTED: 'green', REJECTED: 'red', ARCHIVED: 'default'
  }
  return map[s] || 'default'
}

onMounted(loadProducts)
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; flex-wrap: wrap; }
.total-hint { color: #999; font-size: 13px; }
.code-cell { font-family: monospace; font-weight: 500; }
.muted { color: #ccc; font-size: 12px; }
.detail-section { margin-bottom: 20px; }
.section-title { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
</style>
