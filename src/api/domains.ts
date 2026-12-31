import request from './request'

/** ===================== 库存域 ===================== */

export interface StockItemView {
  itemId: string
  skuCode: string
  warehouseId: string
  qtyAvailable: number
  qtyInbound: number
  qtyOccupied: number
  qtyLocked: number
  reorderPoint: number
  status: string
  remark?: string
}

export function listStock(params?: {
  pageNum?: number
  pageSize?: number
  skuCode?: string
  warehouseId?: string
}): Promise<{ rows: StockItemView[]; total: number }> {
  return request.get('/inventory/stock', { params }) as Promise<{ rows: StockItemView[]; total: number }>
}

export function createStock(data: {
  skuCode: string
  warehouseId: string
  reorderPoint?: number
  remark?: string
}): Promise<StockItemView> {
  return request.post('/inventory/stock', data) as Promise<StockItemView>
}

export function stockInbound(data: {
  skuCode: string
  warehouseId: string
  qty: number
  refType?: string
  refId?: string
  operator?: string
}): Promise<StockItemView> {
  return request.post('/inventory/stock/inbound', data) as Promise<StockItemView>
}

export function stockOccupy(data: {
  skuCode: string
  warehouseId: string
  qty: number
  refType?: string
  refId?: string
  operator?: string
}): Promise<StockItemView> {
  return request.post('/inventory/stock/occupy', data) as Promise<StockItemView>
}

export function stockOutbound(data: {
  skuCode: string
  warehouseId: string
  qty: number
  refType?: string
  refId?: string
  operator?: string
}): Promise<StockItemView> {
  return request.post('/inventory/stock/outbound', data) as Promise<StockItemView>
}

export function stockAdjust(data: {
  skuCode: string
  warehouseId: string
  quota: string
  delta: number
  refType?: string
  refId?: string
  operator?: string
}): Promise<StockItemView> {
  return request.post('/inventory/stock/adjust', data) as Promise<StockItemView>
}

/** ===================== 计划域 ===================== */

export interface ReplenishView {
  reqId: string
  reqNo: string
  skuCode: string
  warehouseId: string
  forecastQty: number
  zFactor: number
  suggestedQty: number
  currentAvailable: number
  reorderPoint: number
  otbBudget: number
  unitCost: number
  otbPassed: boolean
  status: string
  totalQty: number
  remark?: string
}

export function listReplenish(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  skuCode?: string
}): Promise<{ rows: ReplenishView[]; total: number }> {
  return request.get('/planning/req/list', { params }) as Promise<{ rows: ReplenishView[]; total: number }>
}

export function createReplenish(data: {
  skuCode: string
  warehouseId: string
  salesByWindow: Record<string, number>
  currentAvailable: number
  reorderPoint: number
  unitCost: number
  zFactor?: number
  createdBy?: string
  remark?: string
}): Promise<ReplenishView> {
  return request.post('/planning/req', data) as Promise<ReplenishView>
}

export function submitReplenish(reqId: string): Promise<ReplenishView> {
  return request.post(`/planning/req/${reqId}/submit`) as Promise<ReplenishView>
}

/** ===================== 交易域 ===================== */

export interface OrderView {
  orderId: string
  scOrderNo: string
  platformOrderNo: string
  shopId: string
  platform: string
  status: string
  buyerName?: string
  country?: string
  currency: string
  totalAmount: number
  cleanStatus: string
  dirtyReason?: string
  lines: { skuCode: string; qty: number; unitPrice: number; lineAmount: number }[]
}

export function listOrders(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  platform?: string
  cleanStatus?: string
  keyword?: string
}): Promise<{ rows: OrderView[]; total: number }> {
  return request.get('/order/list', { params }) as Promise<{ rows: OrderView[]; total: number }>
}

export function ingestOrder(data: Record<string, any>): Promise<OrderView> {
  return request.post('/order/ingest', data) as Promise<OrderView>
}

export function payOrder(orderId: string): Promise<OrderView> {
  return request.post(`/order/${orderId}/pay`) as Promise<OrderView>
}

export function fixOrder(orderId: string): Promise<OrderView> {
  return request.post(`/order/${orderId}/fix`) as Promise<OrderView>
}

export function cancelOrder(orderId: string, reason: string): Promise<OrderView> {
  return request.post(`/order/${orderId}/cancel`, { reason }) as Promise<OrderView>
}

/** ===================== 履约域 ===================== */

export interface OutboundView {
  outboundId: string
  outboundNo: string
  orderId: string
  scOrderNo: string
  platform: string
  warehouseId: string
  status: string
  trackingNo?: string
  remark?: string
  lines: { lineId: string; skuCode: string; qty: number; pickedQty: number }[]
}

export function listOutbounds(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  warehouseId?: string
  keyword?: string
}): Promise<{ rows: OutboundView[]; total: number }> {
  return request.get('/fulfillment/outbound/list', { params }) as Promise<{ rows: OutboundView[]; total: number }>
}

export function createOutbound(data: {
  orderId: string
  scOrderNo: string
  shopId: string
  platform: string
  warehouseId: string
  lines: { skuCode: string; qty: number }[]
}): Promise<OutboundView> {
  return request.post('/fulfillment/outbound', data) as Promise<OutboundView>
}

export function startPicking(outboundId: string): Promise<OutboundView> {
  return request.post(`/fulfillment/outbound/${outboundId}/start-picking`) as Promise<OutboundView>
}

export function pickLine(outboundId: string, lineId: string, pickedQty: number): Promise<OutboundView> {
  return request.post(`/fulfillment/outbound/${outboundId}/pick`, { lineId, pickedQty }) as Promise<OutboundView>
}

export function completePicking(outboundId: string): Promise<OutboundView> {
  return request.post(`/fulfillment/outbound/${outboundId}/complete-picking`) as Promise<OutboundView>
}

export function shipOutbound(outboundId: string, trackingNo: string): Promise<OutboundView> {
  return request.post(`/fulfillment/outbound/${outboundId}/ship`, { trackingNo }) as Promise<OutboundView>
}

/** ===================== 物流域 ===================== */

export interface ShipmentView {
  shipmentId: string
  shipmentNo: string
  outboundNo: string
  trackingNo: string
  scOrderNo?: string
  destinationCountry?: string
  carrierCode: string
  shipMode: string
  status: string
  labelUrl?: string
  lastTrackStatus?: string
  lastTrackDesc?: string
  exceptionCode?: string
  exceptionDesc?: string
  fees: { estimated?: number; actual?: number; reconciled?: number; diff?: number }
}

export function listShipments(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  carrierCode?: string
  keyword?: string
}): Promise<{ rows: ShipmentView[]; total: number }> {
  return request.get('/logistics/shipment/list', { params }) as Promise<{ rows: ShipmentView[]; total: number }>
}

export function labelShipment(shipmentId: string, labelUrl: string): Promise<ShipmentView> {
  return request.post(`/logistics/shipment/${shipmentId}/label`, { labelUrl }) as Promise<ShipmentView>
}

export function trackShipment(trackingNo: string, nodeStatus: string, nodeDesc?: string, location?: string): Promise<ShipmentView> {
  return request.post(`/logistics/shipment/track/${trackingNo}`, { nodeStatus, nodeDesc, location }) as Promise<ShipmentView>
}

export function timelineShipment(trackingNo: string): Promise<any[]> {
  return request.get(`/logistics/shipment/tracking/${trackingNo}/timeline`) as Promise<any[]>
}

export function actualFeeShipment(shipmentId: string, amount: number): Promise<ShipmentView> {
  return request.post(`/logistics/shipment/${shipmentId}/fee/actual`, { amount }) as Promise<ShipmentView>
}

export function reconcileFee(shipmentId: string, amount: number, source?: string): Promise<ShipmentView> {
  return request.post(`/logistics/shipment/${shipmentId}/fee/reconcile`, { amount, source }) as Promise<ShipmentView>
}

/** ===================== 财务域 ===================== */

export interface ReconView {
  reconId: string
  scOrderNo: string
  platform: string
  orderAmount?: number
  billNet?: number
  logisticsFee?: number
  grossProfit?: number
  reconStatus: number
  reconStatusLabel?: string
  diffType?: string
  diffTypeLabel?: string
  diffAmount?: number
  diffDetail?: string
}

export interface PaymentView {
  paymentId: string
  paymentNo: string
  payeeType: string
  payeeCode: string
  refType?: string
  refNo?: string
  amount: number
  currency: string
  status: string
  remark?: string
}

export function ingestBill(data: {
  platform: string
  scOrderNo: string
  grossAmount: number
  commission?: number
  adsFee?: number
  fbaFee?: number
  storageFee?: number
  refundAmount?: number
  taxFee?: number
  rawRef?: string
}): Promise<any> {
  return request.post('/finance/bill/ingest', data) as Promise<any>
}

export function runReconcile(data: {
  scOrderNo: string
  platform: string
  trackingNo?: string
}): Promise<ReconView> {
  return request.post('/finance/reconcile', data) as Promise<ReconView>
}

export function listRecons(params?: {
  pageNum?: number
  pageSize?: number
  reconStatus?: number
  platform?: string
  keyword?: string
}): Promise<{ rows: ReconView[]; total: number }> {
  return request.get('/finance/recon/list', { params }) as Promise<{ rows: ReconView[]; total: number }>
}

export function createPayment(data: {
  payeeType: string
  payeeCode: string
  refType?: string
  refNo?: string
  amount: number
  currency?: string
  remark?: string
}): Promise<PaymentView> {
  return request.post('/finance/payment', data) as Promise<PaymentView>
}

export function submitPayment(paymentId: string): Promise<PaymentView> {
  return request.post(`/finance/payment/${paymentId}/submit`) as Promise<PaymentView>
}

export function approvePayment(paymentId: string): Promise<PaymentView> {
  return request.post(`/finance/payment/${paymentId}/approve`) as Promise<PaymentView>
}

export function payPayment(paymentId: string): Promise<PaymentView> {
  return request.post(`/finance/payment/${paymentId}/pay`) as Promise<PaymentView>
}

export function listPayments(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  payeeType?: string
}): Promise<{ rows: PaymentView[]; total: number }> {
  return request.get('/finance/payment/list', { params }) as Promise<{ rows: PaymentView[]; total: number }>
}

/** ===================== 审计域 ===================== */

export interface AuditLogView {
  logId: string
  identityId: string
  identityType: string
  action: string
  domain: string
  entityRef?: string
  purpose: string
  resultCount?: number
  exportRef?: string
  occurredAt: string
}

export function auditReadView(domain: string, purpose: string): Promise<any> {
  return request.get('/audit/view/' + domain, { params: { purpose } }) as Promise<any>
}

export function listAuditLogs(params?: {
  pageNum?: number
  pageSize?: number
  identityId?: string
  domain?: string
  action?: string
}): Promise<{ rows: AuditLogView[]; total: number }> {
  return request.get('/audit/logs', { params }) as Promise<{ rows: AuditLogView[]; total: number }>
}

export function createAuditExport(data: {
  domain: string
  entityScope: string
  reason: string
}): Promise<any> {
  return request.post('/audit/export', data) as Promise<any>
}

export function approveAuditExport(exportId: string, approved: boolean, approver?: string): Promise<any> {
  return request.post(`/audit/export/${exportId}/approve`, { approved, approver }) as Promise<any>
}

export function executeAuditExport(exportId: string): Promise<any> {
  return request.post(`/audit/export/${exportId}/execute`) as Promise<any>
}

export function listAuditExports(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
}): Promise<{ rows: any[]; total: number }> {
  return request.get('/audit/export/list', { params }) as Promise<{ rows: any[]; total: number }>
}
