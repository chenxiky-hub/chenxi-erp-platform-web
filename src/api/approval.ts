import request from './request'

export interface ApprovalNodeView {
  seq: number
  requiredRole: string
  approverId: string
  action: string
  comment: string
}

export interface TicketView {
  ticketId: string
  bizType: string
  bizId: string
  bizNo: string
  amount: string
  currency: string
  submitterId: string
  summary: string
  status: string
  nodeIndex: number
  currentRole: string
  canAct?: boolean
  nodes: ApprovalNodeView[]
}

export function submitApproval(data: {
  bizType: string
  bizId: string
  bizNo?: string
  amount?: number
  currency?: string
  summary?: string
}): Promise<{ result: 'AUTO_APPROVED' | 'TICKET_CREATED'; ticketId: string; chain: string[] }> {
  return request.post('/approval/submit', data) as Promise<{ result: 'AUTO_APPROVED' | 'TICKET_CREATED'; ticketId: string; chain: string[] }>
}

export function actApproval(ticketId: string, approve: boolean, comment?: string): Promise<TicketView> {
  return request.post(`/approval/${ticketId}/act`, { approve, comment }) as Promise<TicketView>
}

export function cancelApproval(ticketId: string): Promise<TicketView> {
  return request.post(`/approval/${ticketId}/cancel`) as Promise<TicketView>
}

export function myPending(params?: { pageNum?: number; pageSize?: number }): Promise<{
  rows: TicketView[]
  total: number
  myRoles: string[]
}> {
  return request.get('/approval/my-pending', { params }) as Promise<{ rows: TicketView[]; total: number; myRoles: string[] }>
}

export function listApproval(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
  bizType?: string
}): Promise<{ rows: TicketView[]; total: number }> {
  return request.get('/approval', { params }) as Promise<{ rows: TicketView[]; total: number }>
}
