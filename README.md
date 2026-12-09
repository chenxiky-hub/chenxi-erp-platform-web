# 晨溪 ERP Web · 管理控制台

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://github.com/chenxiky-hub/chenxi-erp-platform/blob/master/LICENSE)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D.svg)
![Ant Design Vue](https://img.shields.io/badge/Ant%20Design%20Vue-4.x-1677FF.svg)

晨溪 ERP 的前端控制台：登录、身份管理、授权、供应商准入与领域事件留痕。布局对齐成熟 ERP 工作台——左侧领域图标栏 + 抽屉二级菜单 + 顶部多页签。对应后端 [`chenxi-erp-platform`](https://github.com/chenxiky-hub/chenxi-erp-platform) 的第一阶段（IAM 身份主数据域）。

## 功能

| 模块 | 状态 | 说明 |
|---|---|---|
| 登录 | 已实现 | 本地 JWT（演示用；生产走 OIDC 授权码 + PKCE） |
| 工作台 | 已实现 | 领域建设进度 + 快速入口 |
| 身份权限 · 身份管理 | 已实现 | 身份列表、登录绑定、授权记录、审批联动授权、离职禁用 |
| 身份权限 · 领域事件 | 已实现 | Outbox 事件留痕查询 |
| 身份权限 · 供应商准入 | 已实现 | 模拟审批通过，建账号 + 最小权限 |
| 关于晨溪 ERP | 已实现 | 设计原则、技术底座、开源仓库 |
| 商品 / 交易 / 履约 / 采购 / 库存 / 财务 / 数据 | 规划中 | 菜单占位，待后端对应域落地后接入 |

## 技术栈

- Vue 3 + TypeScript + Vite 6
- Ant Design Vue 4（中后台 UI，对齐参考项目技术栈）
- Pinia（状态管理：认证 / 页签 / 菜单）+ Vue Router 4
- Axios（对接后端 REST API）

## 快速开始

需要 Node.js 18+ 与 pnpm（推荐）或 npm。

```bash
git clone https://github.com/chenxiky-hub/chenxi-erp-platform-web.git
cd chenxi-erp-platform-web
pnpm install
pnpm dev
```

打开 `http://localhost:5174`。默认演示账号 `13800000000`（员工）；供应商账号需先在「供应商准入」页创建后再登录。

**需要同时启动后端**（默认 `http://localhost:18080`）。后端未启动时页面能打开，但接口会报错。后端启动方式见 [后端仓库 README](https://github.com/chenxiky-hub/chenxi-erp-platform)。前端 `server.proxy['/api'].target` 默认指向 `http://localhost:18080`，与后端默认端口一致；如后端改端口，同步改这里即可。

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
│   ├── config/       菜单树配置（一级领域 + 二级菜单 + 规划域）
│   ├── stores/       Pinia（认证 / 页签 / 菜单状态）
│   ├── components/   SideMenuBar / SubMenuPanel / TabsBar
│   ├── router/       路由 + 登录守卫（规划域生成占位页）
│   ├── layout/       主布局（60px 图标栏 + 顶栏页签 + 内容区）
│   ├── styles/       全局样式（cx-card 等通用卡片）
│   └── views/        页面（登录/工作台/身份/事件/供应商/关于/占位）
└── vite.config.ts    Vite 配置与 API 代理（端口 5174）
```

## 开源协议

Apache License 2.0。
