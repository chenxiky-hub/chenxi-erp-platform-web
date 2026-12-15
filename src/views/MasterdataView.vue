<template>
  <div class="md-page">
    <a-card :bordered="false">
      <div class="toolbar">
        <div>
          <h2 class="title">基础数据</h2>
          <p class="subtitle">店铺 / 平台映射（内外编码翻译字典） / 币种 · 跨域共享主数据</p>
        </div>
      </div>

      <a-tabs v-model:activeKey="activeTab">
        <!-- ===== 店铺 ===== -->
        <a-tab-pane key="shops" tab="店铺">
          <div class="search-bar">
            <a-select v-model:value="shopQuery.platform" placeholder="平台" style="width: 130px" allow-clear @change="loadShops">
              <a-select-option v-for="p in platforms" :key="p" :value="p">{{ p }}</a-select-option>
            </a-select>
            <a-input-search v-model:value="shopQuery.keyword" placeholder="搜索店铺编码/名称" style="width: 220px" allow-clear @search="loadShops" />
            <a-button v-permission="'product:goods:add'" type="primary" size="small" @click="shopCreateOpen = true">新建店铺</a-button>
          </div>
          <a-table :columns="shopColumns" :data-source="shops" :loading="shopLoading" row-key="shopId"
            :pagination="{ pageSize: 10, total: shopTotal, onChange: (p: number) => { shopQuery.pageNum = p; loadShops() } }" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'platform'">
                <a-tag :color="platformColor(record.platform)">{{ record.platform }}</a-tag>
              </template>
              <template v-else-if="column.key === 'status'">
                <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'error'"
                  :text="record.status === 'ACTIVE' ? '正常' : record.status" />
              </template>
              <template v-else-if="column.key === 'action'">
                <a-popconfirm v-if="record.status === 'ACTIVE'" title="停用该店铺？" @confirm="doShopStatus(record, 'SUSPENDED')">
                  <a-button v-permission="'product:goods:edit'" type="link" size="small" danger>停用</a-button>
                </a-popconfirm>
                <a-button v-else v-permission="'product:goods:edit'" type="link" size="small" @click="doShopStatus(record, 'ACTIVE')">启用</a-button>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ===== 平台映射 ===== -->
        <a-tab-pane key="mappings" tab="平台映射">
          <div class="search-bar">
            <a-select v-model:value="mapQuery.mapType" placeholder="映射类型" style="width: 140px" allow-clear @change="loadMappings">
              <a-select-option value="SKU_ITEM">SKU ↔ 平台商品</a-select-option>
              <a-select-option value="SHOP_SITE">店铺 ↔ 站点</a-select-option>
              <a-select-option value="CURRENCY">币种 ↔ 平台币种</a-select-option>
              <a-select-option value="GENERAL">通用映射</a-select-option>
            </a-select>
            <a-select v-model:value="mapQuery.platform" placeholder="平台" style="width: 130px" allow-clear @change="loadMappings">
              <a-select-option v-for="p in platforms" :key="p" :value="p">{{ p }}</a-select-option>
            </a-select>
            <a-input-search v-model:value="mapQuery.keyword" placeholder="搜索内部/外部编码" style="width: 220px" allow-clear @search="loadMappings" />
            <a-button v-permission="'product:goods:add'" type="primary" size="small" @click="mapCreateOpen = true">新增映射</a-button>
          </div>
          <a-table :columns="mapColumns" :data-source="mappings" :loading="mapLoading" row-key="mappingId"
            :pagination="false" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'mapType'">
                <a-tag color="purple">{{ mapTypeLabel(record.mapType) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'internalKey'">
                <code class="kv">{{ record.internalKey }}</code>
              </template>
              <template v-else-if="column.key === 'externalKey'">
                <code class="kv">{{ record.externalKey }}</code>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ===== 币种 ===== -->
        <a-tab-pane key="currencies" tab="币种">
          <a-table :columns="currencyColumns" :data-source="currencies" :loading="currencyLoading"
            row-key="currencyCode" :pagination="false" size="small">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'symbol'">
                <span class="symbol">{{ record.symbol }}</span>
              </template>
              <template v-else-if="column.key === 'status'">
                <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status" />
              </template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 新建店铺 -->
    <a-modal v-model:open="shopCreateOpen" title="新建店铺" @ok="submitShop" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="店铺编码" required><a-input v-model:value="shopForm.shopCode" placeholder="如：EB-US-001" /></a-form-item>
        <a-form-item label="店铺名称" required><a-input v-model:value="shopForm.shopName" placeholder="如：晨溪美国站" /></a-form-item>
        <a-form-item label="平台" required>
          <a-select v-model:value="shopForm.platform">
            <a-select-option v-for="p in platforms" :key="p" :value="p">{{ p }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="站点"><a-input v-model:value="shopForm.site" placeholder="如：US / DE" /></a-form-item>
        <a-form-item label="结算币种">
          <a-select v-model:value="shopForm.currency" style="width: 120px">
            <a-select-option v-for="c in currencies" :key="c.currencyCode" :value="c.currencyCode">
              {{ c.currencyCode }} {{ c.symbol }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 新增映射 -->
    <a-modal v-model:open="mapCreateOpen" title="新增平台映射" @ok="submitMapping" :confirm-loading="submitting" destroy-on-close>
      <a-form layout="vertical">
        <a-form-item label="映射类型" required>
          <a-select v-model:value="mapForm.mapType">
            <a-select-option value="SKU_ITEM">SKU ↔ 平台商品</a-select-option>
            <a-select-option value="SHOP_SITE">店铺 ↔ 站点</a-select-option>
            <a-select-option value="CURRENCY">币种 ↔ 平台币种</a-select-option>
            <a-select-option value="GENERAL">通用映射</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="平台" required>
          <a-select v-model:value="mapForm.platform">
            <a-select-option v-for="p in platforms" :key="p" :value="p">{{ p }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="内部编码" required><a-input v-model:value="mapForm.internalKey" placeholder="如 SKU-001 / CNY" /></a-form-item>
        <a-form-item label="外部编码" required><a-input v-model:value="mapForm.externalKey" placeholder="如平台 itemID / ¥" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  listShops, createShop, updateShopStatus, listMappings, upsertMapping, listCurrencies
} from '@/api/product'
import type { ShopView, MappingView, CurrencyView } from '@/api/product'

const platforms = ['EBAY', 'AMAZON', 'TEMU', 'VC', 'OTHER']
const activeTab = ref('shops')

// ===== 店铺 =====
const shopColumns = [
  { title: '店铺编码', dataIndex: 'shopCode', width: 120 },
  { title: '名称', dataIndex: 'shopName', width: 160, ellipsis: true },
  { title: '平台', key: 'platform', width: 90 },
  { title: '站点', dataIndex: 'site', width: 70 },
  { title: '币种', dataIndex: 'currency', width: 70 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 80 }
]
const shops = ref<ShopView[]>([])
const shopTotal = ref(0)
const shopLoading = ref(false)
const shopQuery = reactive({ pageNum: 1, platform: undefined as string | undefined, keyword: '' })

async function loadShops() {
  shopLoading.value = true
  try {
    const params: Record<string, any> = { pageNum: shopQuery.pageNum, pageSize: 10 }
    if (shopQuery.platform) params.platform = shopQuery.platform
    if (shopQuery.keyword?.trim()) params.keyword = shopQuery.keyword.trim()
    const r = await listShops(params)
    shops.value = r.rows
    shopTotal.value = r.total
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    shopLoading.value = false
  }
}

async function doShopStatus(shop: ShopView, status: string) {
  try {
    await updateShopStatus(shop.shopId, status)
    message.success(status === 'ACTIVE' ? '已启用' : '已停用')
    await loadShops()
  } catch (e: any) { message.error(e?.message || '操作失败') }
}

const shopCreateOpen = ref(false)
const shopForm = reactive({ shopCode: '', shopName: '', platform: 'EBAY', site: '', currency: 'USD' })

async function submitShop() {
  if (!shopForm.shopCode.trim() || !shopForm.shopName.trim()) {
    message.warning('请填写店铺编码和名称')
    return
  }
  submitting.value = true
  try {
    await createShop({ ...shopForm, site: shopForm.site || undefined })
    message.success('店铺已创建')
    shopCreateOpen.value = false
    await loadShops()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '创建失败')
  } finally {
    submitting.value = false
  }
}

// ===== 映射 =====
const mapColumns = [
  { title: '类型', key: 'mapType', width: 120 },
  { title: '平台', dataIndex: 'platform', width: 90 },
  { title: '内部编码', key: 'internalKey', ellipsis: true },
  { title: '外部编码', key: 'externalKey', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 70 }
]
const mappings = ref<MappingView[]>([])
const mapLoading = ref(false)
const mapQuery = reactive({ mapType: undefined as string | undefined, platform: undefined as string | undefined, keyword: '' })

async function loadMappings() {
  mapLoading.value = true
  try {
    const params: Record<string, any> = {}
    if (mapQuery.mapType) params.mapType = mapQuery.mapType
    if (mapQuery.platform) params.platform = mapQuery.platform
    if (mapQuery.keyword?.trim()) params.keyword = mapQuery.keyword.trim()
    const r = await listMappings(params)
    mappings.value = r.rows
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    mapLoading.value = false
  }
}

const mapCreateOpen = ref(false)
const mapForm = reactive({ mapType: 'SKU_ITEM', platform: 'EBAY', internalKey: '', externalKey: '' })

async function submitMapping() {
  if (!mapForm.internalKey.trim() || !mapForm.externalKey.trim()) {
    message.warning('请填写内部与外部编码')
    return
  }
  submitting.value = true
  try {
    await upsertMapping(mapForm)
    message.success('映射已保存')
    mapCreateOpen.value = false
    await loadMappings()
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

// ===== 币种 =====
const currencyColumns = [
  { title: '编码', dataIndex: 'currencyCode', width: 80 },
  { title: '名称', dataIndex: 'currencyName', width: 120 },
  { title: '符号', key: 'symbol', width: 80 },
  { title: '精度', dataIndex: 'precision', width: 70 },
  { title: '状态', key: 'status', width: 80 }
]
const currencies = ref<CurrencyView[]>([])
const currencyLoading = ref(false)

async function loadCurrencies() {
  currencyLoading.value = true
  try {
    currencies.value = await listCurrencies()
  } catch (e: any) {
    message.error(e?.response?.data?.message || '加载失败')
  } finally {
    currencyLoading.value = false
  }
}

const submitting = ref(false)

function platformColor(p: string) {
  const map: Record<string, string> = { EBAY: 'red', AMAZON: 'orange', TEMU: 'geekblue', VC: 'green', OTHER: 'default' }
  return map[p] || 'default'
}

function mapTypeLabel(t: string) {
  const map: Record<string, string> = { SKU_ITEM: 'SKU↔商品', SHOP_SITE: '店铺↔站点', CURRENCY: '币种', GENERAL: '通用' }
  return map[t] || t
}

onMounted(() => {
  loadShops()
  loadMappings()
  loadCurrencies()
})
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; flex-wrap: wrap; gap: 12px; }
.title { margin: 0; font-size: 18px; }
.subtitle { margin: 4px 0 0; color: #999; font-size: 13px; }
.search-bar { display: flex; gap: 12px; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
.kv { font-family: monospace; font-size: 12px; background: #f5f5f5; padding: 1px 6px; border-radius: 3px; }
.symbol { font-size: 16px; font-weight: 600; }
</style>
