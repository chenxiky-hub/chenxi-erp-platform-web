import request from './request'

/** 采购单（PO）视图 */
export interface PoView {
  poId: string
  poNo: string
  supplierId: string
  currency: string
  status: string
  totalAmount: string
  lineCount: number
  receivedAmount: string
  approvalId: string
  sealFileUrl: string
  promisedDate?: string
  overdue?: boolean
  remark: string
  lines: PoLineView[]
}

export interface PoLineView {
  lineId: string
  sku: string
  qty: string
  unitPrice: string
  amount: string
  receivedQty: string
  rejectedQty?: string
  remark: string
}


export function listPo(params?: {
  pageNum?: number
  pageSize?: number
  supplierId?: string
  status?: string
  keyword?: string
}): Promise<{ rows: PoView[]; total: number }> {
  return request.get('/po', { params }) as Promise<{ rows: PoView[]; total: number }>
}

export function getPo(poId: string): Promise<PoView> {
  return request.get(`/po/${poId}`) as Promise<PoView>
}

export function createPo(data: {
  supplierId: string
  currency?: string
  remark?: string
  lines: { sku: string; qty: number; unitPrice: number; remark?: string }[]
}): Promise<PoView> {
  return request.post('/po', data) as Promise<PoView>
}

export function submitPo(poId: string): Promise<PoView> {
  return request.post(`/po/${poId}/submit`) as Promise<PoView>
}

export function approvePo(poId: string, approvalId?: string): Promise<PoView> {
  return request.post(`/po/${poId}/approve`, { approvalId }) as Promise<PoView>
}

export function rejectPo(poId: string, approvalId?: string): Promise<PoView> {
  return request.post(`/po/${poId}/reject`, { approvalId }) as Promise<PoView>
}

export function issuePo(poId: string): Promise<PoView> {
  return request.post(`/po/${poId}/issue`) as Promise<PoView>
}

export function sealPo(poId: string, sealFileUrl: string): Promise<PoView> {
  return request.post(`/po/${poId}/seal`, { sealFileUrl }) as Promise<PoView>
}

export function receivePo(poId: string, lineId: string, qty: number): Promise<PoView> {
  return request.post(`/po/${poId}/receive`, { lineId, qty }) as Promise<PoView>
}

export function settlePo(poId: string): Promise<PoView> {
  return request.post(`/po/${poId}/settle`) as Promise<PoView>
}


// ===== 备货需求（电商采购源头） =====

export interface ReqLineView {
  lineId: string
  sku: string
  qty: string
  supplierId: string
  convertedQty: string
  pending: string
  remark: string
}

export interface ReqView {
  requisitionId: string
  reqNo: string
  source: string
  status: string
  createdBy: string
  remark: string
  lineCount: number
  lines: ReqLineView[]
}

export function listReq(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  keyword?: string
}): Promise<{ rows: ReqView[]; total: number }> {
  return request.get('/req', { params }) as Promise<{ rows: ReqView[]; total: number }>
}

export function getReq(id: string): Promise<ReqView> {
  return request.get(`/req/${id}`) as Promise<ReqView>
}

export function createReq(data: {
  source?: string
  remark?: string
  lines: { sku: string; qty: number; supplierId: string; remark?: string }[]
}): Promise<ReqView> {
  return request.post('/req', data) as Promise<ReqView>
}

export function confirmReq(id: string): Promise<ReqView> {
  return request.post(`/req/${id}/confirm`) as Promise<ReqView>
}

export function cancelReq(id: string): Promise<ReqView> {
  return request.post(`/req/${id}/cancel`) as Promise<ReqView>
}

export function convertReq(id: string, currency?: string): Promise<{
  requisition: ReqView
  pos: { poId: string; poNo: string; supplierId: string; lineCount: number; status: string }[]
}> {
  return request.post(`/req/${id}/convert`, { currency }) as Promise<{
    requisition: ReqView
    pos: { poId: string; poNo: string; supplierId: string; lineCount: number; status: string }[]
  }>
}

// ===== 逾期（催交底座） =====

export function listOverduePo(params?: {
  pageNum?: number
  pageSize?: number
}): Promise<{ rows: (PoView & { overdueDays: number })[]; total: number }> {
  return request.get('/po/overdue-list', { params }) as Promise<{ rows: (PoView & { overdueDays: number })[]; total: number }>
}

// ===== 质检收货升级 =====

export function receivePoWithQc(poId: string, lineId: string, qty: number, rejectedQty?: number): Promise<PoView> {
  return request.post(`/po/${poId}/receive`, { lineId, qty, rejectedQty }) as Promise<PoView>
}

// issue 增加交期参数（覆盖旧版）
export function issuePoWithDate(poId: string, promisedDate: string): Promise<PoView> {
  return request.post(`/po/${poId}/issue`, { promisedDate }) as Promise<PoView>
}

// ===== 请购单 PR（跟单工作台） =====

export interface PrLineView {
  lineId: string
  sku: string
  qty: string
  supplierId: string
  unitPrice: string
  amount: string
  convertedQty: string
  remark: string
}

export interface PrView {
  prId: string
  prNo: string
  requisitionId: string
  status: string
  createdBy: string
  remark: string
  lineCount: number
  totalAmount: string
  unpricedCount: number
  lines: PrLineView[]
}

export function listPr(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  keyword?: string
}): Promise<{ rows: PrView[]; total: number }> {
  return request.get('/pr', { params }) as Promise<{ rows: PrView[]; total: number }>
}

export function getPr(prId: string): Promise<PrView> {
  return request.get(`/pr/${prId}`) as Promise<PrView>
}

export function pricePrLine(prId: string, lineId: string, unitPrice: number, supplierId?: string): Promise<PrView> {
  return request.post(`/pr/${prId}/lines/${lineId}/price`, { unitPrice, supplierId }) as Promise<PrView>
}

export function pricePrBatch(prId: string, lines: { lineId: string; unitPrice: number; supplierId?: string }[]): Promise<PrView> {
  return request.post(`/pr/${prId}/lines/price-batch`, { lines }) as Promise<PrView>
}

export function confirmPr(prId: string): Promise<PrView> {
  return request.post(`/pr/${prId}/confirm`) as Promise<PrView>
}

export function cancelPr(prId: string): Promise<PrView> {
  return request.post(`/pr/${prId}/cancel`) as Promise<PrView>
}

export function issuePr(prId: string, currency?: string): Promise<{
  pr: PrView
  pos: { poId: string; poNo: string; supplierId: string; lineCount: number; status: string }[]
}> {
  return request.post(`/pr/${prId}/issue`, { currency }) as Promise<{
    pr: PrView
    pos: { poId: string; poNo: string; supplierId: string; lineCount: number; status: string }[]
  }>
}

// 需求审批链（对齐上家）
export function submitReq(id: string): Promise<ReqView> {
  return request.post(`/req/${id}/submit`) as Promise<ReqView>
}

export function approveReq(id: string): Promise<ReqView> {
  return request.post(`/req/${id}/approve`) as Promise<ReqView>
}

export function rejectReq(id: string): Promise<ReqView> {
  return request.post(`/req/${id}/reject`) as Promise<ReqView>
}

export function generatePrFromReq(id: string): Promise<{
  requisition: ReqView
  pr: { prId: string; prNo: string; requisitionId: string; lineCount: number; status: string }
}> {
  return request.post(`/req/${id}/generate-pr`) as Promise<{
    requisition: ReqView
    pr: { prId: string; prNo: string; requisitionId: string; lineCount: number; status: string }
  }>
}
