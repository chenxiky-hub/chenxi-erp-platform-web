# 晨溪 ERP Web · 管理控制台

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://github.com/chenxiky-hub/chenxi-erp-platform/blob/master/LICENSE)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D.svg)
![Element Plus](https://img.shields.io/badge/Element%20Plus-2.9-409EFF.svg)

晨溪 ERP 的前端控制台：登录、身份管理、授权、供应商准入与领域事件留痕。对应后端 [`chenxi-erp-platform`](https://github.com/chenxiky-hub/chenxi-erp-platform) 的第一阶段（IAM 身份主数据域）。

## 功能

| 模块 | 状态 | 说明 |
|---|---|---|
| 登录 | 已实现 | 本地 JWT（演示用；生产走 OIDC 授权码 + PKCE） |
| 身份管理 | 已实现 | 身份列表、登录绑定、授权记录、审批联动授权、离职禁用 |
| 供应商准入 | 已实现 | 模拟审批通过，建账号 + 最小权限 |
| 领域事件 | 已实现 | Outbox 事件留痕查询 |
| 商品 / 交易 / 履约 / 财务 | 规划中 | 菜单占位，待后端对应域落地后接入 |

## 技术栈

- Vue 3 + TypeScript + Vite 6
- Element Plus（中后台 UI）
- Pinia（状态管理）+ Vue Router 4
- Axios（对接后端 REST API）

## 快速开始

需要 Node.js 18+ 与 pnpm（推荐）或 npm。

```bash
git clone https://github.com/chenxiky-hub/chenxi-erp-platform-web.git
cd chenxi-erp-platform-web
pnpm install
pnpm dev
```

打开 `http://localhost:5173`。默认演示账号 `13800000000`（员工）；供应商账号需先在「供应商准入」页创建后再登录。

**需要同时启动后端**（默认 `http://localhost:18080`）。后端未启动时页面能打开，但接口会报错。后端启动方式见 [后端仓库 README](https://github.com/chenxiky-hub/chenxi-erp-platform)。

如需改后端地址，编辑 `vite.config.ts` 里 `server.proxy['/api'].target`。

## 构建

```bash
pnpm build       # 类型检查 + 打包
pnpm type-check  # 仅类型检查
```

产物在 `dist/`。

## 目录结构

```
chenxi-erp-platform-web/
├── src/
│   ├── api/          Axios 封装 + IAM 接口
│   ├── types/        API 类型定义（对齐后端 R<T> 返回结构）
│   ├── stores/       Pinia（认证状态）
│   ├── router/       路由 + 登录守卫
│   ├── layout/       主布局（侧边栏 + 顶栏）
│   └── views/        页面（登录/身份/事件/供应商/关于）
└── vite.config.ts    Vite 配置与 API 代理
```

## 开源协议

Apache License 2.0。
