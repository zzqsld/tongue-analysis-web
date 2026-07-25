# 后端接口契约说明

本文档用于指导后续真实后端服务的对接。当前前端已实现对应的 Mock 层，便于独立开发与演示。

---

## 1. 舌诊分析接口（已提供，直接使用）

### 1.1 接口信息

| 项目 | 内容 |
|------|------|
| 地址 | `POST https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64` |
| 内容类型 | `application/json` |
| 鉴权 | 当前版本无鉴权（生产环境建议通过网关或 `x-api-key` 加固） |
| 最大体积 | 6MB |

### 1.2 请求体

```json
{
  "image_base64": "string"
}
```

- `image_base64`：图片 Base64 字符串，支持纯 Base64 或 `data:image/jpeg;base64,...` Data URL 格式。

### 1.3 响应体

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

### 1.4 错误码

| 状态码 | 说明 |
|--------|------|
| 400 | 缺少/无效 image_base64 |
| 500 | 推理异常 |

---

## 2. 登录接口（Mock 层待替换）

### 2.1 登录

| 项目 | 内容 |
|------|------|
| 地址 | `POST /api/auth/login` |
| 内容类型 | `application/json` |

请求体：

```json
{
  "username": "string",
  "password": "string"
}
```

响应体：

```json
{
  "code": 200,
  "data": {
    "id": "string",
    "username": "string",
    "token": "string"
  }
}
```

### 2.2 注册

| 项目 | 内容 |
|------|------|
| 地址 | `POST /api/auth/register` |
| 内容类型 | `application/json` |

请求体：

```json
{
  "username": "string",
  "password": "string"
}
```

响应体：

```json
{
  "code": 200,
  "data": {
    "id": "string",
    "username": "string",
    "token": "string"
  }
}
```

### 2.3 错误码

| 状态码 | 说明 |
|--------|------|
| 400 | 参数缺失或格式错误 |
| 401 | 用户名或密码错误 |
| 409 | 用户名已存在 |

---

## 3. 分析记录接口（Mock 层待替换）

所有记录接口需在请求头中携带登录凭证，例如：

```
Authorization: Bearer <token>
```

### 3.1 创建记录

| 项目 | 内容 |
|------|------|
| 地址 | `POST /api/records` |
| 内容类型 | `application/json` |

请求体：

```json
{
  "image": "data:image/jpeg;base64,...",
  "result": {
    "detected_count": 1,
    "detections": [...],
    "constitution": { "primary": "阳虚质", "scores": {...} },
    "inference_ms": 378.09
  },
  "primaryConstitution": "阳虚质",
  "featureNames": ["白苔舌"]
}
```

响应体：

```json
{
  "code": 200,
  "data": {
    "id": "string",
    "userId": "string",
    "createdAt": "2026-07-22T10:00:00Z",
    "image": "string",
    "result": {...},
    "primaryConstitution": "string",
    "featureNames": ["string"]
  }
}
```

### 3.2 查询记录

| 项目 | 内容 |
|------|------|
| 地址 | `GET /api/records` |
| 参数 | `keyword`, `startDate`, `endDate`, `constitution`, `page`, `pageSize` |

响应体：

```json
{
  "code": 200,
  "data": {
    "list": [...],
    "total": 100,
    "page": 1,
    "pageSize": 10
  }
}
```

### 3.3 单条记录详情

| 项目 | 内容 |
|------|------|
| 地址 | `GET /api/records/:id` |

响应体：

```json
{
  "code": 200,
  "data": {
    "id": "string",
    "userId": "string",
    "createdAt": "string",
    "image": "string",
    "result": {...},
    "primaryConstitution": "string",
    "featureNames": ["string"]
  }
}
```

### 3.4 获取主体质列表

| 项目 | 内容 |
|------|------|
| 地址 | `GET /api/records/constitutions` |

响应体：

```json
{
  "code": 200,
  "data": ["阳虚质", "气虚质", "平和质"]
}
```

---

## 4. 对接建议

1. **鉴权**：舌诊 AI 服务当前无鉴权，生产环境建议通过 Edge Function 或网关转发，避免将密钥暴露在前端。
2. **图片存储**：分析记录中的 `image` 字段建议后端存储为 URL，前端当前使用 Data URL 与 Mock 层兼容。
3. **CORS**：如舌诊服务出现跨域限制，可通过后端代理调用 `/predict_base64`。
4. **字段映射**：前端类型定义位于 `src/types/tongue.ts`，后端字段名可与之保持一致。
