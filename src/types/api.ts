/** 后端统一返回结构 R<T> */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

/** 登录结果：四种登录方式统一结构（RBAC 扩展 roles/permissions） */
export interface LoginResult {
  token: string
  identityId: string
  loginName: string
  idType: string
  status: string
  expiresIn: number
  roles: string[]
  permissions: string[]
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

/** 第三方授权页下发结果：mode=mock 时 authorizeUrl/state 为 null */
export interface AuthorizeResult {
  mode: 'mock' | 'real'
  authorizeUrl: string | null
  state: string | null
  expiresIn: number
}

/** 通讯录同步结果 */
export interface SyncResult {
  provider: string
  mode: string
  total: number
  created: number
  updated: number
  skipped: number
}

export interface DomainEvent {
  eventId: string
  aggregateId: string
  payload: string
  occurredAt: string
}

// ===== RBAC 基建类型 =====

/** 角色 */
export interface Role {
  roleId: string
  roleCode: string
  roleName: string
  roleSort: number
  status: 'ACTIVE' | 'DISABLED'
  remark: string
  builtIn: boolean
  menuIds: string[]
}

/** 菜单树节点（管理树与用户路由树共用） */
export interface MenuNode {
  menuId: string
  parentId: string
  menuName: string
  menuType: 'M' | 'C' | 'F'
  orderNum: number
  path: string | null
  component: string | null
  perms: string | null
  icon: string | null
  visible: boolean
  children: MenuNode[]
}

/** 字典类型 */
export interface DictType {
  dictType: string
  dictName: string
  status: 'ACTIVE' | 'DISABLED'
  remark: string
  itemCount: number
}

/** 字典数据项 */
export interface DictData {
  dictCode: string
  dictType: string
  dictLabel: string
  dictValue: string
  orderNum: number
  isDefault: boolean
  status: 'ACTIVE' | 'DISABLED'
  remark: string
}

/** 字典前端选项 */
export interface DictOption {
  label: string
  value: string
  isDefault: boolean
}

/** 系统参数 */
export interface SysConfig {
  configKey: string
  configName: string
  configValue: string
  builtIn: boolean
  remark: string
}
