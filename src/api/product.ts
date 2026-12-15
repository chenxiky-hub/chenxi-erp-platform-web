import request from './request'

/** 商品视图 */
export interface ProductView {
  productId: string
  pdmGoodsCode: string
  name: string
  category: string
  attributes: Record<string, string>
  qcStandard: string
  uom: string
  status: string
  remark: string
}

export function listProducts(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  keyword?: string
}): Promise<{ rows: ProductView[]; total: number }> {
  return request.get('/product', { params }) as Promise<{ rows: ProductView[]; total: number }>
}

export function getProduct(productId: string): Promise<ProductView> {
  return request.get(`/product/${productId}`) as Promise<ProductView>
}

export function createProduct(data: {
  name: string
  category?: string
  uom?: string
  remark?: string
  attributes?: Record<string, string>
  qcStandard?: string
}): Promise<ProductView> {
  return request.post('/product', data) as Promise<ProductView>
}

export function startProject(productId: string): Promise<ProductView> {
  return request.post(`/product/${productId}/start-project`) as Promise<ProductView>
}

export function verifyProduct(productId: string, pass: boolean): Promise<ProductView> {
  return request.post(`/product/${productId}/verify`, { pass }) as Promise<ProductView>
}

export function markListable(productId: string): Promise<ProductView> {
  return request.post(`/product/${productId}/mark-listable`) as Promise<ProductView>
}

export function reopenProduct(productId: string): Promise<ProductView> {
  return request.post(`/product/${productId}/reopen`) as Promise<ProductView>
}

// ===== masterdata =====

export interface ShopView {
  shopId: string
  shopCode: string
  shopName: string
  platform: string
  site: string
  currency: string
  status: string
  authExpires: string
  remark: string
}

export interface MappingView {
  mappingId: string
  mapType: string
  platform: string
  internalKey: string
  externalKey: string
  extJson: string
  status: string
}

export interface CurrencyView {
  currencyCode: string
  currencyName: string
  symbol: string
  precision: number
  status: string
  remark: string
}

export function listShops(params?: {
  pageNum?: number
  pageSize?: number
  platform?: string
  keyword?: string
}): Promise<{ rows: ShopView[]; total: number }> {
  return request.get('/masterdata/shops', { params }) as Promise<{ rows: ShopView[]; total: number }>
}

export function createShop(data: {
  shopCode: string
  shopName: string
  platform: string
  site?: string
  currency?: string
  remark?: string
}): Promise<ShopView> {
  return request.post('/masterdata/shops', data) as Promise<ShopView>
}

export function updateShopStatus(shopId: string, status: string): Promise<void> {
  return request.post(`/masterdata/shops/${shopId}/status`, { status }) as Promise<void>
}

export function listMappings(params?: {
  mapType?: string
  platform?: string
  keyword?: string
}): Promise<{ rows: MappingView[]; total: number }> {
  return request.get('/masterdata/mappings', { params }) as Promise<{ rows: MappingView[]; total: number }>
}

export function translateMapping(mapType: string, platform: string, internalKey: string, reverse?: boolean): Promise<string> {
  return request.get('/masterdata/mappings/translate', { params: { mapType, platform, internalKey, reverse } }) as Promise<unknown> as Promise<string>
}

export function upsertMapping(data: {
  mapType: string
  platform: string
  internalKey: string
  externalKey: string
  extJson?: string
}): Promise<{ mappingId: string }> {
  return request.post('/masterdata/mappings', data) as Promise<{ mappingId: string }>
}

export function listCurrencies(): Promise<CurrencyView[]> {
  return request.get('/masterdata/currencies') as Promise<CurrencyView[]>
}
