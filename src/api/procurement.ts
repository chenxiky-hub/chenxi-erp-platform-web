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

