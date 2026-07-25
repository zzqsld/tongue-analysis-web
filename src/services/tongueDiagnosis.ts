import type { TongueResult } from '@/types/bailaishi';

const API_BASE_URL = 'https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net';

export type ColorLevel = 1 | 2 | 3;

/**
 * 将文件转换为 Base64 字符串（自动去除 Data URL 前缀）
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // 去掉 Data URL 前缀，只保留纯 Base64；服务也支持 Data URL，保留也可
      const base64 = result.split(',')[1] ?? result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 调用舌诊 AI Base64 接口
 * @param imageBase64 图片 Base64 字符串
 */
export async function diagnoseTongue(imageBase64: string, colorLevel: ColorLevel = 2): Promise<TongueResult> {
  const response = await fetch(`${API_BASE_URL}/predict_base64`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ image_base64: imageBase64, color_level: colorLevel }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`舌诊分析失败: ${response.status} ${text}`);
  }

  return (await response.json()) as TongueResult;
}

/**
 * 调用舌诊 AI multipart 文件接口（备用）
 * @param file 图片文件
 */
export async function diagnoseTongueFile(file: File, colorLevel: ColorLevel = 2): Promise<TongueResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('color_level', String(colorLevel));

  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`舌诊分析失败: ${response.status} ${text}`);
  }

  return (await response.json()) as TongueResult;
}

/**
 * 健康检查
 */
export async function healthCheck() {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`健康检查失败: ${response.status}`);
  }
  return response.json();
}

/**
 * 获取标签列表
 */
export async function getLabels() {
  const response = await fetch(`${API_BASE_URL}/labels`);
  if (!response.ok) {
    throw new Error(`获取标签失败: ${response.status}`);
  }
  return response.json();
}
