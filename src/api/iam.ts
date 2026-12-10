import request from './request'
import type { LoginResult, SmsSendResult, Identity, DomainEvent, User } from '@/types/api'

/** 历史手机号直登（保留兼容） */
export function login(mobile: string): Promise<LoginResult> {
  return request.post('/auth/login', { mobile }) as Promise<LoginResult>
}

/** ① 账号密码登录 */
export function loginByPassword(username: string, password: string): Promise<LoginResult> {
  return request.post('/auth/login/password', { username, password }) as Promise<LoginResult>
}

/** ②-a 下发短信验证码 */
export function sendSmsCode(mobile: string): Promise<SmsSendResult> {
  return request.post('/auth/sms/send', { mobile }) as Promise<SmsSendResult>
}

/** ②-b 短信验证码登录 */
export function loginBySms(mobile: string, code: string): Promise<LoginResult> {
  return request.post('/auth/login/sms', { mobile, code }) as Promise<LoginResult>
}

/** ③ 飞书授权码登录 */
export function loginByFeishu(code: string): Promise<LoginResult> {
  return request.post('/auth/login/feishu', { code }) as Promise<LoginResult>
}

/** ④ 钉钉授权码登录 */
export function loginByDingtalk(code: string): Promise<LoginResult> {
  return request.post('/auth/login/dingtalk', { code }) as Promise<LoginResult>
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

/** ===== 用户模块 ===== */

export function listUsers(): Promise<User[]> {
  return request.get('/users') as Promise<User[]>
}

export function createUser(data: {
  name: string
  username: string
  password: string
  mobile?: string
  idType?: string
  orgId?: string
}): Promise<User> {
  return request.post('/users', data) as Promise<User>
}

export function updateUser(
  identityId: string,
  data: { name?: string; orgId?: string; deptId?: string }
): Promise<User> {
  return request.put(`/users/${identityId}`, data) as Promise<User>
}

export function changePassword(identityId: string, newPassword: string): Promise<void> {
  return request.post(`/users/${identityId}/password`, { newPassword }) as Promise<void>
}

export function disableUser(identityId: string): Promise<void> {
  return request.post(`/users/${identityId}/disable`) as Promise<void>
}

export function enableUser(identityId: string): Promise<void> {
  return request.post(`/users/${identityId}/enable`) as Promise<void>
}
