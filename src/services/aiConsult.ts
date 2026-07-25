import { supabase } from '@/db/supabase';
import type { AIConsultParams, ConsultationMessage } from '@/types/bailaishi';

export interface StructuredReportResult {
  consult_summary: string;
  primary_symptoms: string[];
  formal_advice: string;
  model: 'deepseek' | 'qwen';
}

/**
 * 统一清理 AI 返回中的常见 Markdown 标记，避免在纯文本 UI 中出现 **、#、- 等符号噪音。
 */
export function sanitizeAIText(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, block => block.replace(/```/g, '').trim())
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 从长回答中提取“建议：”后的正式建议正文。
 */
export function extractFormalAdvice(content: string): string {
  const cleaned = sanitizeAIText(content || '');
  if (!cleaned) return '';

  const patterns = [
    /生活调理方面[，,:：]?\s*建议[:：]/,
    /调理方面[，,:：]?\s*建议[:：]/,
    /正式建议[:：]/,
    /建议[:：]/,
  ];

  let bestIndex = -1;
  let bestLength = 0;
  for (const pattern of patterns) {
    const matched = pattern.exec(cleaned);
    if (!matched || matched.index < 0) continue;
    const end = matched.index + matched[0].length;
    if (bestIndex === -1 || end < bestIndex) {
      bestIndex = end;
      bestLength = matched[0].length;
    }
  }

  if (bestIndex > 0 && bestIndex < cleaned.length) {
    const candidate = cleaned.slice(bestIndex).trim();
    if (candidate.length >= 20) {
      return candidate;
    }
  }

  return cleaned.replace(/^正式建议\s*/g, '').trim();
}

/**
 * 调用 AI 问诊 Edge Function
 * - DeepSeek 与 Qwen 路由统一封装
 * - 密钥在服务端机密中配置，不暴露给前端
 */
export async function consultAI(params: AIConsultParams): Promise<string> {
  const { data, error } = await supabase.functions.invoke('ai-consult', {
    body: params,
  });

  if (error) {
    throw new Error(error.message || 'AI 问诊调用失败');
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data?.reply ?? '';
}

/**
 * 生成报告结构化内容（摘要/症状/正式建议）。
 */
export async function generateStructuredReport(params: {
  model: 'deepseek' | 'qwen';
  messages: ConsultationMessage[];
  context?: AIConsultParams['context'];
  finalConstitution?: string;
  finalAdvice?: string;
}): Promise<StructuredReportResult> {
  const { data, error } = await supabase.functions.invoke('ai-consult', {
    body: {
      task: 'report',
      model: params.model,
      messages: params.messages,
      context: params.context,
      report_input: {
        final_constitution: params.finalConstitution,
        final_advice: params.finalAdvice,
      },
    },
  });

  if (error) {
    throw new Error(error.message || '报告结构化生成失败');
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  const report = data?.report;
  if (!report) {
    throw new Error('报告结构化结果为空');
  }

  return {
    consult_summary: sanitizeAIText(report.consult_summary || ''),
    primary_symptoms: Array.isArray(report.primary_symptoms)
      ? report.primary_symptoms.map((s: string) => sanitizeAIText(s)).filter(Boolean)
      : [],
    formal_advice: extractFormalAdvice(report.formal_advice || ''),
    model: (report.model === 'qwen' ? 'qwen' : 'deepseek'),
  };
}

/**
 * 生成唯一消息 ID
 */
export function createMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 构建用户消息
 */
export function buildUserMessage(content: string): ConsultationMessage {
  return {
    id: createMessageId(),
    role: 'user',
    content,
    createdAt: new Date().toISOString(),
  };
}

/**
 * 构建 AI 消息
 */
export function buildAssistantMessage(content: string): ConsultationMessage {
  return {
    id: createMessageId(),
    role: 'assistant',
    content: sanitizeAIText(content),
    createdAt: new Date().toISOString(),
  };
}
