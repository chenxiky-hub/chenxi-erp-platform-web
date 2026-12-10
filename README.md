# 晨溪 ERP Web · 管理控制台

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://github.com/chenxiky-hub/chenxi-erp-platform/blob/master/LICENSE)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D.svg)
![Ant Design Vue](https://img.shields.io/badge/Ant%20Design%20Vue-4.x-1677FF.svg)

晨溪 ERP 的前端控制台：登录、身份管理、用户同步、授权、供应商准入与领域事件留痕。布局对齐成熟 ERP 工作台——左侧领域图标栏 + 抽屉二级菜单 + 顶部多页签。对应后端 [`chenxi-erp-platform`](https://github.com/chenxiky-hub/chenxi-erp-platform) 的第一阶段（IAM 身份主数据域）。

## 功能

| 模块 | 状态 | 说明 |
|---|---|---|
| 登录 · 账号密码 | 已实现 | 账号 + BCrypt 密码，种子账号 `13800000000` / `123456` |
| 登录 · 手机验证码 | 已实现 | 60s 重发倒计时，dev 自动回填验证码；新手机号自动注册 |
| 登录 · 飞书 / 钉钉 | 已实现 | 跟随后端 `idp.mode` 自动切换：mock 用演示授权码一键登录；real 跳转真实授权页，由 `/auth/callback` 回调页带 `code + state` 完成登录 |
| 工作台 | 已实现 | 领域建设进度 + 快速入口 |
| 身份权限 · 用户管理 | 已实现 | 用户列表、新建、编辑、改密（旧 token 失效）、停用/启用；一键同步飞书 / 钉钉通讯录并展示同步结果 |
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

打开 `http://localhost:5174`。登录页四个 Tab 任选：
- **账号密码**：默认演示账号 `13800000000` / `123456`（员工）。
- **验证码登录**：输入手机号点「获取验证码」，dev 环境验证码会在页面直接显示并自动回填。
- **飞书 / 钉钉**：登录页会向后端探测 `idp.mode`。mock 模式输入演示授权码（如 `feishu-u-001`、`dingtalk-u-001`）即可一键登录；real 模式点击按钮跳转第三方授权页，授权后由 `/auth/callback` 完成登录。首次登录自动建账号（最小权限）。

**需要同时启动后端**（默认 `http://localhost:18080`）。后端未启动时页面能打开，但接口会报错。后端启动方式见 [后端仓库 README](https://github.com/chenxiky-hub/chenxi-erp-platform)。前端 `server.proxy['/api'].target` 默认指向 `http://localhost:18080`，与后端默认端口一致；如后端改端口，同步改这里即可。

### 真实飞书 / 钉钉登录配置

后端设 `IDP_MODE=real` 并配好企业应用凭证后，本仓库还需一个环境变量：

```bash
VITE_IDP_REDIRECT_URI=https://your-domain.com/auth/callback
```

该地址必须与后端 `FEISHU_REDIRECT_URI` / `DINGTALK_REDIRECT_URI` 以及开放平台登记的回调地址完全一致，并且**公网可达**（本地开发需内网穿透）。未设置时默认取 `当前站点 origin + /auth/callback`。

回调流程：登录页把后端下发的一次性 `state` 存进 `sessionStorage` → 跳授权页 → 回调页比对 `state` → 携带 `code + state` 调后端登录接口（后端再校验并消费 `state`，防 CSRF / 重放）。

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
│   ├── api/          Axios 封装 + IAM 接口（登录 / 用户 / 通讯录同步）
│   ├── types/        API 类型定义（对齐后端 R<T> 返回结构）
│   ├── config/       菜单树配置（一级领域 + 二级菜单 + 规划域）
│   ├── stores/       Pinia（认证 / 页签 / 菜单状态）
│   ├── components/   SideMenuBar / SubMenuPanel / TabsBar
│   ├── router/       路由 + 登录守卫（规划域生成占位页）
│   ├── layout/       主布局（60px 图标栏 + 顶栏页签 + 内容区）
│   ├── styles/       全局样式（cx-card 等通用卡片）
│   └── views/        页面（四方式登录 / OAuth 回调 / 工作台 / 用户管理 / 身份 / 事件 / 供应商 / 关于 / 占位）
└── vite.config.ts    Vite 配置与 API 代理（端口 5174）
```

## 开源协议

Apache License 2.0。
