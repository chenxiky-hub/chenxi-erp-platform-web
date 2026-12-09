/** 后端统一返回结构 R<T> */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

export interface LoginResult {
  token: string
  identityId: string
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

export interface DomainEvent {
  eventId: string
  aggregateId: string
  payload: string
  occurredAt: string
}
