import request from './request'
import type { LoginResult, Identity, DomainEvent } from '@/types/api'

/** 本地登录（演示用；生产走 OIDC 授权码 + PKCE） */
export function login(mobile: string): Promise<LoginResult> {
  return request.post('/auth/login', { mobile }) as Promise<LoginResult>
}

/** 身份列表 */
export function listIdentities(): Promise<Identity[]> {
  return request.get('/internal/identity') as Promise<Identity[]>
}

/** 领域事件列表 */
export function listEvents(): Promise<DomainEvent[]> {
  return request.get('/internal/identity/events') as Promise<DomainEvent[]>
}

/** 供应商准入 */
export function createPartner(data: {
  name: string
  mobile: string
  vendorId: string
  approvalId: string
}): Promise<{ identityId: string }> {
  return request.post('/internal/identity/partners', data) as Promise<{ identityId: string }>
}

/** 审批联动授权 */
export function grantByApproval(
  identityId: string,
  data: { scope: string; operations: string; approvalId: string }
): Promise<void> {
  return request.post(`/internal/identity/${identityId}/grants`, data) as Promise<void>
}

/** 离职禁用 */
export function disableIdentity(identityId: string): Promise<void> {
  return request.post(`/internal/identity/${identityId}/disable`) as Promise<void>
}
