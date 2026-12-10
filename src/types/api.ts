/** 后端统一返回结构 R<T> */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 登录结果：四种登录方式统一结构 */
export interface LoginResult {
  token: string
  identityId: string
  loginName: string
  idType: string
  status: string
  expiresIn: number
}

/** 验证码下发结果：dev 透出 devCode，prod 为 null */
export interface SmsSendResult {
  devCode: string | null
  expiresIn: number
}

export interface IdpBinding {
  idpType: string
  externalId: string
}

export interface AccessGrant {
  grantId: string
  dataScope: string
  operations: string
  purpose: string
  source: string
}

export interface Identity {
  identityId: string
  idType: string
  name: string
  mobile: string
  orgId: string
  deptId: string
  status: string
  bindings: IdpBinding[]
  grants: AccessGrant[]
}

/** 用户视图（用户模块，无 bindings/grants 明细） */
export interface User {
  identityId: string
  idType: string
  name: string
  mobile: string
  orgId: string
  deptId: string
  status: string
}

export interface DomainEvent {
  eventId: string
  aggregateId: string
  payload: string
  occurredAt: string
}
