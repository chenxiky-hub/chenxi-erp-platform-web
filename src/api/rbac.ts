import request from './request'
import type { Role, MenuNode, DictType, DictData, DictOption, SysConfig, LoginLogRow } from '@/types/api'

// ===== 角色 =====

export function listRoles(status?: string): Promise<Role[]> {
  return request.get('/roles', { params: status ? { status } : {} }) as Promise<Role[]>
}

export function createRole(data: {
  roleCode: string
  roleName: string
  roleSort?: number
  remark?: string
}): Promise<Role> {
  return request.post('/roles', data) as Promise<Role>
}

export function updateRole(
  roleId: string,
  data: { roleName: string; roleSort?: number; remark?: string }
): Promise<Role> {
  return request.put(`/roles/${roleId}`, data) as Promise<Role>
}

export function changeRoleStatus(roleId: string, action: 'enable' | 'disable'): Promise<Role> {
  return request.post(`/roles/${roleId}/${action}`) as Promise<Role>
}

export function deleteRole(roleId: string): Promise<void> {
  return request.delete(`/roles/${roleId}`) as Promise<void>
}

/** 角色菜单授权（整体替换） */
export function grantRoleMenus(roleId: string, menuIds: string[]): Promise<Role> {
  return request.put(`/roles/${roleId}/menus`, { menuIds }) as Promise<Role>
}

export function getRoleMenuIds(roleId: string): Promise<string[]> {
  return request.get(`/roles/${roleId}/menus`) as Promise<string[]>
}

/** 用户分配 */
export function assignRoleIdentity(roleId: string, identityId: string): Promise<void> {
  return request.post(`/roles/${roleId}/identities/${identityId}`) as Promise<void>
}

export function revokeRoleIdentity(roleId: string, identityId: string): Promise<void> {
  return request.delete(`/roles/${roleId}/identities/${identityId}`) as Promise<void>
}

export function listRoleIdentities(roleId: string): Promise<string[]> {
  return request.get(`/roles/${roleId}/identities`) as Promise<string[]>
}

export function listRolesOfIdentity(identityId: string): Promise<Role[]> {
  return request.get(`/roles/by-identity/${identityId}`) as Promise<Role[]>
}

// ===== 菜单 =====

/** 全量菜单树（管理端） */
export function listMenuTree(): Promise<MenuNode[]> {
  return request.get('/menus') as Promise<MenuNode[]>
}

/** 当前登录用户菜单树（动态路由） */
export function listUserMenuTree(): Promise<MenuNode[]> {
  return request.get('/menus/user') as Promise<MenuNode[]>
}

export function createMenu(data: Partial<{
  parentId: string
  menuName: string
  menuType: 'M' | 'C' | 'F'
  orderNum: number
  path: string
  component: string
  perms: string
  icon: string
  visible: boolean
}>): Promise<MenuNode> {
  return request.post('/menus', data) as Promise<MenuNode>
}

export function updateMenu(
  menuId: string,
  data: Partial<{
    parentId: string
    menuName: string
    orderNum: number
    path: string
    component: string
    perms: string
    icon: string
    visible: boolean
  }>
): Promise<MenuNode> {
  return request.put(`/menus/${menuId}`, data) as Promise<MenuNode>
}

export function deleteMenu(menuId: string): Promise<void> {
  return request.delete(`/menus/${menuId}`) as Promise<void>
}

// ===== 字典 =====

export function listDictTypes(): Promise<DictType[]> {
  return request.get('/dicts/types') as Promise<DictType[]>
}

export function createDictType(data: { dictType: string; dictName: string; remark?: string }): Promise<DictType> {
  return request.post('/dicts/types', data) as Promise<DictType>
}

export function updateDictType(dictType: string, data: { dictName: string; remark?: string }): Promise<DictType> {
  return request.put(`/dicts/types/${dictType}`, data) as Promise<DictType>
}

export function deleteDictType(dictType: string): Promise<void> {
  return request.delete(`/dicts/types/${dictType}`) as Promise<void>
}

/** 前端下拉选项 */
export function getDictOptions(dictType: string): Promise<DictOption[]> {
  return request.get(`/dicts/${dictType}/options`) as Promise<DictOption[]>
}

export function listDictItems(dictType: string): Promise<DictData[]> {
  return request.get(`/dicts/${dictType}/items`) as Promise<DictData[]>
}

export function addDictItem(
  dictType: string,
  data: { dictLabel: string; dictValue: string; orderNum?: number; isDefault?: boolean; remark?: string }
): Promise<DictData> {
  return request.post(`/dicts/${dictType}/items`, data) as Promise<DictData>
}

export function updateDictItem(
  dictCode: string,
  data: { dictLabel?: string; orderNum?: number; isDefault?: boolean; remark?: string }
): Promise<DictData> {
  return request.put(`/dicts/items/${dictCode}`, data) as Promise<DictData>
}

export function deleteDictItem(dictCode: string): Promise<void> {
  return request.delete(`/dicts/items/${dictCode}`) as Promise<void>
}

// ===== 系统参数 =====

export function listConfigs(): Promise<SysConfig[]> {
  return request.get('/configs') as Promise<SysConfig[]>
}

export function getConfigValue(configKey: string): Promise<string> {
  return request.get(`/configs/${configKey}/value`) as Promise<string>
}

export function createConfig(data: {
  configKey: string
  configName: string
  configValue: string
  remark?: string
}): Promise<SysConfig> {
  return request.post('/configs', data) as Promise<SysConfig>
}

export function updateConfig(
  configKey: string,
  data: { configName?: string; configValue: string; remark?: string }
): Promise<SysConfig> {
  return request.put(`/configs/${configKey}`, data) as Promise<SysConfig>
}

export function deleteConfig(configKey: string): Promise<void> {
  return request.delete(`/configs/${configKey}`) as Promise<void>
}

// ===== 登录日志 =====

export function listLoginLogs(params?: {
  pageNum?: number
  pageSize?: number
  loginType?: string
  identityId?: string
  success?: boolean
}): Promise<{ rows: LoginLogRow[]; total: number }> {
  return request.get('/login-logs', { params }) as Promise<{ rows: LoginLogRow[]; total: number }>
}
