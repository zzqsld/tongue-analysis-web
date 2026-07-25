# 舌诊预测接口详细规范

本文件包含舌诊 AI 服务两个预测接口的完整请求/响应规范、示例代码与错误处理建议。

## 接口基址

```
https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net
```

当前版本无鉴权，直接调用即可。

---

## POST /predict_base64（推荐）

适用于低代码平台、秒哒自定义插件、小程序、H5 等场景。JSON + Base64 更容易在可视化流程中编排。

### 请求

- **URL**：`https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64`
- **Method**：`POST`
- **Content-Type**：`application/json`
- **Body**：

```json
{
  "image_base64": "..."
}
```

`image_base64` 支持两种格式：
- 纯 Base64 字符串
- Data URL 格式，例如 `data:image/jpeg;base64,/9j/4AAQ...`

### curl 示例

```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -d '{"image_base64":""}' \
  "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64"
```

### 成功响应

```json
{
  "detected_count": 1,
  "detections": [
    {
      "class": 9,
      "name": "白苔舌",
      "confidence": 0.9345,
      "box": [102, 75, 445, 420]
    }
  ],
  "constitution": {
    "primary": "阳虚质",
    "scores": {
      "平和质": 20.0,
      "气虚质": 25.0,
      "阳虚质": 30.0
    }
  },
  "inference_ms": 378.09
}
```

### TypeScript 调用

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

async function diagnoseTongueBase64(imageBase64: string): Promise<TongueDiagnosisResult> {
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

### Python 调用

```python
import base64
import requests

url = "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64"

with open("tongue.jpg", "rb") as f:
    b64 = base64.b64encode(f.read()).decode("utf-8")

resp = requests.post(url, json={"image_base64": b64}, timeout=30)
print(resp.json())
```

### 错误码

| 状态码 | 说明 |
|--------|------|
| 400 | Missing image_base64 / Invalid base64 payload / Empty image bytes |
| 500 | 推理异常 |

---

## POST /predict（multipart 文件上传）

适用于传统文件上传场景，如后端服务、文件管理后台等。

### 请求

- **URL**：`https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict`
- **Method**：`POST`
- **Content-Type**：`multipart/form-data`
- **字段**：
  - `file`：图片文件（jpg/jpeg/png）

### curl 示例

```bash
curl -X POST \
  -F "file=@tongue.jpg" \
  "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict"
```

### TypeScript 调用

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

### Python 调用

```python
import requests

url = "https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict"

with open("tongue.jpg", "rb") as f:
    resp = requests.post(url, files={"file": f}, timeout=30)

print(resp.json())
```

### 错误码

| 状态码 | 说明 |
|--------|------|
| 400 | No file uploaded / Empty file name / Empty file content |
| 500 | 服务内部错误（模型未就绪、推理异常等） |

---

## 前端图片转 Base64 辅助函数

```typescript
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 去掉 Data URL 前缀，只保留纯 Base64
      const base64 = result.split(",")[1] ?? result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
```

> 服务同时支持纯 Base64 与 Data URL 格式，因此保留前缀也可以直接提交。

---

## 结果展示建议

拿到预测结果后，建议按以下方式展示给用户：

1. **主体质**：用醒目字体展示 `constitution.primary`。
2. **体质分布**：用条形图或进度条展示 `constitution.scores` 中各体质分数。
3. **舌象特征**：列出 `detections`，每项显示名称、置信度与边框坐标。
4. **推理耗时**：在页面角落展示 `inference_ms`（毫秒）。
5. **异常处理**：当 `detected_count === 0` 时提示用户重新拍摄。
