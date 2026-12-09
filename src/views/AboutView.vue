<template>
  <el-card shadow="never" class="about-card">
    <template #header><span>关于晨溪 ERP</span></template>
    <div class="content">
      <h3>面向中小跨境电商的可组合 ERP</h3>
      <p>把电商全链路按领域拆开，做成可组合、可渐进启用、AI 原生的 ERP 底座，服务多平台、多店铺、人少活多的中小跨境出海团队。</p>

      <h4>核心设计原则</h4>
      <ol>
        <li>按限界上下文拆分，不按功能模块拆分</li>
        <li>绞杀者式演进，不一次性重写</li>
        <li>领域模型即 AI 的可复用底座</li>
        <li>读写非对称，对外按读写分层授权</li>
        <li>身份归一 + 单一组织主源</li>
      </ol>

      <h4>当前阶段</h4>
      <p>第一阶段 · 身份主数据域（IAM）已落地，商品 / 交易 / 履约 / 库存 / 采购 / 计划 / 财务 / 物流域规划中。</p>

      <div class="links">
        <a href="https://github.com/chenxiky-hub/chenxi-erp-platform" target="_blank">后端仓库</a>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.about-card { max-width: 800px; }
.content { font-size: 14px; color: #344054; line-height: 1.8; }
.content h3 { color: #101828; margin-top: 0; }
.content h4 { color: #101828; margin: 24px 0 8px; }
.links { margin-top: 24px; }
.links a { color: #1570ef; text-decoration: none; }
</style>
