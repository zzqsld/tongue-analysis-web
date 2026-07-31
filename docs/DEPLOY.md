# 秒哒部署提示词（直接复制给秒哒 AI）

```text
请帮我把这个 React + Supabase 的中医舌诊应用完整部署上线，并配置好后端。压缩包里是完整源码，请按以下步骤执行，每一步完成后告诉我结果。

## 一、项目说明

这是一个中医舌诊健康管理应用：
- 前端：React 18 + TypeScript + Vite + Tailwind + shadcn/ui，移动端和桌面端响应式
- 后端：Supabase（数据库 + Auth + Edge Functions）
- 功能：匿名可用（记录存本设备 localStorage），登录后记录自动迁移到云端
- 舌诊：调用一个独立的 Azure 图像识别 API，通过 Edge Function 转发代理（密钥只在服务端）

## 二、安装与构建

1. 解压压缩包，进入项目根目录
2. 用 pnpm 安装依赖：pnpm install
3. 确认 .env 里已有 VITE_SUPABASE_URL、VITE_SUPABASE_ANON_KEY、VITE_APP_ID 三项（这是连接你这个 Supabase 实例的配置，保留即可）
4. 构建：pnpm build（如果有报错先解决再继续）

## 三、数据库初始化（重要）

1. 执行建表迁移：运行 supabase/migrations/00001_create_knowledge_base_and_visit_records.sql
   - 会创建 7 张表：visit_records、herbs、formulas、food_therapy、classics、constitution_rules、herb_symptom_map
   - 已配置好 RLS 行级安全：知识库表公开只读，visit_records 用户只能读写自己的记录
2. 导入知识库数据：执行 supabase/seed_knowledge.sql（约13MB，23824行）
   - 包含：1273条药材、174条中成药、165条食疗、19200段经典条文、72条体质规则、2940条症状映射
   - 这一步必须做，否则知识库检索和 AI 问诊没有数据

## 四、配置后端密钥（Supabase Secrets）

在 Supabase 的 Edge Functions Secrets（或项目环境变量）里配置以下 4 个密钥：

1. DEEPSEEK_API_KEY = <你的 DeepSeek API Key>
2. QWEN_API_KEY = <你的通义千问 API Key>
3. TONGUE_API_KEY = <舌诊 API Key ID，与 Azure API_KEYS_JSON 的 key 一致>
4. TONGUE_API_SECRET = <舌诊 API Secret，与 Azure API_KEYS_JSON 的 secret 一致>

注意：TONGUE_API_KEY 和 TONGUE_API_SECRET 必须与 Azure 服务端的 API_KEYS_JSON 完全一致，否则舌诊接口会报 401。这两个密钥只放在服务端，绝对不能写进前端代码或 .env。

## 五、部署 Edge Functions

部署 supabase/functions/ 下的三个函数：
1. ai-consult —— AI 问诊（调用 DeepSeek/Qwen）
2. knowledge-search —— 知识库检索
3. tongue-proxy —— 舌诊 Azure API 转发代理（在服务端做 HMAC-SHA256 签名）

## 六、验证（全部通过才算完成）

1. 打开应用首页，不登录直接走一遍：基础问卷 → 舌诊上传 → AI 问诊 → 生成报告，确认匿名模式可用
2. 舌诊上传一张舌头图片，确认能返回检测结果（检测框、体质、置信度）
3. 注册一个账号并登录，确认之前匿名的记录自动同步到云端
4. 历史记录页确认能看到保存的问诊记录
5. 检查浏览器源码里搜不到 TONGUE_API_SECRET（确认密钥没有泄露到前端）

有任何一步报错，把错误信息发给我，不要跳过。
```

---

## 给你（人类）的补充说明

压缩包位置：`D:\TCM-Tongue\app-d6sw7q13ow75_app_version-d9rabv71ips0\miaoda_tongue_app_deploy.zip`（4.9MB）

部署后如果舌诊报 401，说明 Azure 的 `API_KEYS_JSON` 和秒哒的 `TONGUE_API_KEY`/`TONGUE_API_SECRET` 不一致，核对两边密钥。

如果 AI 问诊没数据，说明 `seed_knowledge.sql` 没执行或没执行完，去数据库维护页看 `herbs` 表应该有 1273 行。
