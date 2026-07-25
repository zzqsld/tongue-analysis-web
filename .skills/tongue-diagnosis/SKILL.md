
# 舌诊 AI 技能

本技能封装了一个部署在 Azure 上的舌诊 AI 服务。用户上传舌头照片后，服务会返回检测到的舌象特征（21 类）以及对应的中医体质分析（9 类）。

## 能力概述

- **服务基址**：`https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net`
- **数据格式**：JSON（预测接口同时支持 `multipart/form-data` 与 Base64）
- **鉴权**：当前版本无鉴权（建议上线前通过网关或 `x-api-key` 加固）
- **最大上传体积**：6MB（由服务端 `MAX_CONTENT_MB` 控制）

可用接口：

| 方法 | 路径 | 用途 |
|------|------|------|
| GET | `/health` | 健康检查、模型加载状态、运行时信息 |
| GET | `/labels` | 获取 21 类舌象标签与 9 类体质标签 |
| POST | `/predict` | 通过 `multipart/form-data` 上传图片 |
| POST | `/predict_base64` | 通过 JSON + Base64 上传图片（推荐用于低代码/插件） |

## 推荐工作流

1. （可选）调用 `GET /health` 确认服务可用且 `model_loaded: true`。
2. （可选）调用 `GET /labels` 获取可展示的舌象与体质标签列表。
3. 用户上传舌头照片，前端将其转为 Base64。
4. 调用 `POST /predict_base64` 提交 `{ image_base64: string }`。
5. 解析返回结果，展示：
   - 主体质 `constitution.primary`
   - 各项体质得分 `constitution.scores`
   - 检测到的舌象特征 `detections[].name` / `confidence` / `box`
   - 推理耗时 `inference_ms`

> 详细参数与代码示例见 `references/predict-api.md`。

## 生成期用法（Agent 直接调用）

在 Agent 会话中直接调用 API，无需 Edge Function。当前版本无需鉴权，直接请求即可。

### 1. 健康检查

```typescript
async function healthCheck() {
  const resp = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/health"
  );
  if (!resp.ok) throw new Error(`Health check failed: ${resp.status}`);
  return await resp.json();
}
```

### 2. 获取标签

```typescript
async function getLabels() {
  const resp = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/labels"
  );
  if (!resp.ok) throw new Error(`Labels request failed: ${resp.status}`);
  return await resp.json();
}
```

### 3. 预测（推荐 Base64）

```typescript
interface TongueDiagnosisResult {
  detected_count: number;
  detections: Array<{
    class: number;
    name: string;
    confidence: number;
    box: [number, number, number, number];
  }>;
  constitution: {
    primary: string;
    scores: Record<string, number>;
  };
  inference_ms: number;
}

async function diagnoseTongue(imageBase64: string): Promise<TongueDiagnosisResult> {
  const resp = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: imageBase64 }),
    }
  );

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Tongue diagnosis failed: ${resp.status} ${text}`);
  }

  return await resp.json();
}
```

### 4. 预测（multipart 文件上传）

```typescript
async function diagnoseTongueFile(file: File): Promise<TongueDiagnosisResult> {
  const form = new FormData();
  form.append("file", file);

  const resp = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict",
    {
      method: "POST",
      body: form,
    }
  );

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Tongue diagnosis failed: ${resp.status} ${text}`);
  }

  return await resp.json();
}
```

### Python 调用示例

```python
import base64
import requests

url = "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64"
with open("tongue.jpg", "rb") as f:
    b64 = base64.b64encode(f.read()).decode("utf-8")

resp = requests.post(url, json={"image_base64": b64}, timeout=30)
print(resp.json())
```

## 生成后用法（应用内调用）

### 秒哒自定义插件配置

在秒哒中创建自定义插件时，按以下方式配置：

| 配置项 | 值 |
|--------|-----|
| 插件名 | `tongue_diagnose_api` |
| 方法 | `POST` |
| URL | `https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64` |
| 请求体 | `{ "image_base64": "string" }` |

调用示例：

```text
请使用 @tongue_diagnose_api 生成一个小程序页面：
上传舌象图片 -> 调用插件 -> 展示体质结论与舌象特征明细。
```

### 前端直接调用（Web/H5/小程序）

```javascript
async function predictBase64(imageBase64) {
  const resp = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_base64: imageBase64 }),
    }
  );
  return await resp.json();
}
```

### 通过 Edge Function 转发（生产环境推荐）

如果后续加了网关鉴权（如 `x-api-key`），不要让密钥暴露在前端，应通过 Edge Function 转发：

```typescript
// edge-functions/tongue-diagnose.ts
import { serve } from "https://deno.land/std/http/server.ts";

serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  let imageBase64: string;
  try {
    const body = await req.json();
    imageBase64 = body.image_base64;
    if (!imageBase64) throw new Error("Missing image_base64");
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // 如上线后启用鉴权，从 Deno.env 读取，不要写死
  const apiKey = Deno.env.get("TONGUE_DIAGNOSIS_API_KEY");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }

  const upstream = await fetch(
    "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64",
    {
      method: "POST",
      headers,
      body: JSON.stringify({ image_base64: imageBase64 }),
    }
  );

  if (!upstream.ok) {
    const text = await upstream.text();
    return new Response(
      JSON.stringify({ error: `Upstream error: ${upstream.status}`, detail: text }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const data = await upstream.json();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
```

前端调用：

```typescript
async function diagnoseFromEdge(imageBase64: string) {
  const { data, error } = await supabase.functions.invoke("tongue-diagnose", {
    body: { image_base64: imageBase64 },
  });
  if (error) throw error;
  return data;
}
```

## 参数说明

### 请求参数

#### `POST /predict_base64`

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| `image_base64` | `string` | 是 | 图片 Base64 字符串，支持纯 Base64 或 `data:image/jpeg;base64,...` Data URL 格式 |

#### `POST /predict`

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| `file` | `File` / `Blob` | 是 | 图片文件，支持 jpg/jpeg/png |

### 返回字段说明

| 字段路径 | 类型 | 说明 |
|----------|------|------|
| `detected_count` | `number` | 检测到的目标数量 |
| `detections` | `array` | 检测结果列表 |
| `detections[].class` | `number` | 类别 ID（0~20） |
| `detections[].name` | `string` | 类别中文名，如"白苔舌" |
| `detections[].confidence` | `number` | 置信度（0~1） |
| `detections[].box` | `[number, number, number, number]` | 边框像素坐标 `[x1, y1, x2, y2]` |
| `constitution.primary` | `string` | 主体质，如"阳虚质" |
| `constitution.scores` | `object` | 各体质百分比/分数，键为体质名 |
| `inference_ms` | `number` | 推理耗时（毫秒） |

## 错误码

### `POST /predict`

| 状态码 | 说明 |
|--------|------|
| 400 | No file uploaded / Empty file name / Empty file content |
| 500 | 服务内部错误（模型未就绪、推理异常等） |

### `POST /predict_base64`

| 状态码 | 说明 |
|--------|------|
| 400 | Missing image_base64 / Invalid base64 payload / Empty image bytes |
| 500 | 推理异常 |

## 注意事项

1. **上线前加鉴权**：当前版本无鉴权，生产环境建议通过 Azure APIM、网关签名或自定义请求头 `x-api-key` 加固。
2. **密钥安全**：如果启用 `x-api-key`，仅允许在 Edge Function 服务端读取环境变量，严禁暴露到前端。
3. **Base64 体积**：服务端限制最大 6MB，前端转 Base64 后注意体积控制，必要时先压缩图片。
4. **图片质量**：为提升识别准确率，建议在自然光下拍摄，舌头尽量居中、清晰、无遮挡。
5. **结果仅供参考**：舌诊结果属于 AI 分析结论，不能替代专业医疗诊断。
6. **版本治理**：每次发版更新 `APP_REV`，并通过 `/health` 验证 `rev` 与 `model_loaded`。

## 相关文件

- `references/predict-api.md` — 预测接口完整规范与示例
