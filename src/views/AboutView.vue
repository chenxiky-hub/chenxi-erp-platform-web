<template>
  <div class="cx-card about-card">
    <div class="card-header">关于晨溪 ERP</div>
    <div class="about-grid">
      <section class="main-col">
        <h3>面向中小跨境电商的可组合 ERP</h3>
        <p class="lead">把电商全链路按领域拆开，做成可组合、可渐进启用、AI 原生的 ERP 底座，服务多平台、多店铺、人少活多的中小跨境出海团队。</p>

        <h4>核心设计原则</h4>
        <ol class="principles">
          <li>按限界上下文拆分，不按功能模块拆分</li>
          <li>绞杀者式演进，不一次性重写</li>
          <li>领域模型即 AI 的可复用底座</li>
          <li>读写非对称，对外按读写分层授权</li>
          <li>身份归一 + 单一组织主源</li>
        </ol>
      </section>

      <aside class="side-col">
        <div class="info-block">
          <h4>当前阶段</h4>
          <p>第一阶段 · 身份主数据域（IAM）已落地，商品 / 交易 / 履约 / 库存 / 采购 / 计划 / 财务 / 物流域规划中。</p>
        </div>
        <div class="info-block">
          <h4>技术底座</h4>
          <div class="tags">
            <span>Spring Boot 3.2 / JDK 17</span>
            <span>DDD 分层 + Outbox</span>
            <span>Vue 3 + ant-design-vue</span>
            <span>H2 + JWT（过渡态）</span>
          </div>
        </div>
        <div class="info-block">
          <h4>开源</h4>
          <p>Apache-2.0 协议，欢迎共建。</p>
          <div class="links">
            <a href="https://github.com/chenxiky-hub/chenxi-erp-platform" target="_blank" rel="noreferrer">后端仓库 →</a>
            <a href="https://github.com/chenxiky-hub/chenxi-erp-platform-web" target="_blank" rel="noreferrer">前端仓库 →</a>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.about-card {
  width: 100%;
}
.card-header {
  padding: 14px 16px;
  font-weight: 600;
  color: #101828;
  border-bottom: 1px solid #f0f2f5;
}
.about-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(300px, 0.9fr);
  gap: 32px;
  padding: 24px 28px 32px;
  font-size: 14px;
  color: #344054;
  line-height: 1.8;
}
.main-col h3 {
  color: #101828;
  margin: 0 0 8px;
}
.main-col .lead {
  margin: 0 0 24px;
  max-width: 760px;
}
h4 {
  color: #101828;
  margin: 0 0 10px;
  font-size: 14px;
}
.principles {
  margin: 0;
  padding-left: 20px;
  max-width: 760px;
}
.principles li {
  margin-bottom: 4px;
}
.side-col {
  border-left: 1px solid #f0f2f5;
  padding-left: 28px;
}
.info-block {
  margin-bottom: 22px;
}
.info-block:last-child {
  margin-bottom: 0;
}
.info-block p {
  margin: 0;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tags span {
  padding: 3px 10px;
  background: #f0f5ff;
  color: #2e5aac;
  border-radius: 4px;
  font-size: 12px;
}
.links {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.links a {
  color: #1890ff;
  text-decoration: none;
}
.links a:hover {
  text-decoration: underline;
}
@media (max-width: 1200px) {
  .about-grid {
    grid-template-columns: 1fr;
  }
  .side-col {
    border-left: none;
    border-top: 1px solid #f0f2f5;
    padding-left: 0;
    padding-top: 22px;
  }
}
</style>
