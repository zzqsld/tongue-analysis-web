# tongue-analysis-web

舌象体质分析 Web 应用 —— 用户上传舌象照片，后端 AI 分析并返回体质倾向，前端卡片式展示。支持匿名使用（记录存本设备）与登录云端同步。

> 本应用输出为体质倾向分析与健康参考信息，不构成医疗建议。

## 功能

- **舌象分析**：拍照/相册上传，图片压缩后调用分析 API，卡片展示体质标签、舌象特征、置信度
- **AI 问诊**：基于知识库 RAG 的多轮对话（DeepSeek / 通义千问）
- **基础问卷**：生活习惯与身心状态问卷，参与体质综合评估
- **历史记录**：问诊报告保存、筛选、详情查看
- **匿名/登录双模式**：
  - 匿名：记录存本设备 `localStorage`，可完整使用
  - 登录：记录自动迁移到 Supabase 云端，多设备同步
- **知识库**：体质规则、药食同源、药材、经典条文（23824 条）

## 技术栈

- 前端：React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- 后端：Supabase（PostgreSQL + Auth + Edge Functions）
- AI：DeepSeek / 通义千问（Edge Function 调用）
- 舌诊模型：[tongue-analysis-api](https://github.com/zzqsld/tongue-analysis-api)（独立 Azure 服务，经 `tongue-proxy` Edge Function 转发）

## 架构

```
浏览器
  ├── 静态页面（React SPA）
  ├── Supabase Auth（登录）
  ├── Supabase DB（visit_records / 知识库表）
  └── Supabase Edge Functions
        ├── ai-consult        → DeepSeek / Qwen
        ├── knowledge-search  → 知识库 RAG
        └── tongue-proxy      → Azure 舌诊 API（HMAC 签名在服务端）
```

舌诊 API 密钥只存在于服务端（Edge Function），浏览器不接触，防止盗刷。

## 目录结构

```
src/
├── pages/            # 页面（首页/问卷/舌诊/问诊/报告/历史/登录）
├── components/       # UI 组件（舌象上传、结果卡片、体质图等）
├── contexts/         # AuthContext / VisitContext
├── services/         # API 与数据访问（tongueDiagnosis/visitRecords/aiConsult/auth）
├── db/               # Supabase 客户端
├── lib/              # 工具（设备指纹）
└── types/            # TypeScript 类型

supabase/
├── migrations/       # 建表 SQL（7 张表 + RLS）
├── functions/        # Edge Functions（ai-consult / knowledge-search / tongue-proxy）
├── secrets/          # 必填密钥声明
└── seed_knowledge.sql  # 知识库数据（23824 行）
```

## 本地开发

```bash
pnpm install

# 配置 .env（参考 .env.example）
# VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_APP_ID

pnpm dev
```

## 后端初始化

1. 执行建表：`supabase/migrations/00001_create_knowledge_base_and_visit_records.sql`
2. 导入知识库：`supabase/seed_knowledge.sql`
3. 配置 Supabase Secrets：
   - `DEEPSEEK_API_KEY`、`QWEN_API_KEY`
   - `TONGUE_API_KEY`、`TONGUE_API_SECRET`（需与舌诊 API 服务端 `API_KEYS_JSON` 一致）
4. 部署 Edge Functions：`ai-consult`、`knowledge-search`、`tongue-proxy`

详细部署步骤见 [DEPLOY.md](docs/DEPLOY.md)（如包含在仓库内）。

## 构建部署

```bash
pnpm build   # 产出 dist/ 纯静态文件，可部署到任意静态托管
```

## 合规说明

- 全站使用"舌象体质分析""健康参考"表述，不含医疗诊断词汇
- 结果页固定显示免责声明：本结果仅供健康参考，不构成医疗建议，如有不适请及时就医

## 许可证

[Apache License 2.0](LICENSE)

## 免责声明

本应用输出仅供健康参考，不构成医疗建议，不能替代执业医师面诊。
