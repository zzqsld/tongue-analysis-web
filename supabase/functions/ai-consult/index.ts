import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConsultRequest {
  task?: 'consult' | 'report';
  model?: 'deepseek' | 'qwen';
  messages: Message[];
  context?: {
    intake_summary?: string;
    tongue_result?: Record<string, unknown>;
    knowledge_result?: Record<string, unknown>;
  };
  report_input?: {
    final_constitution?: string;
    final_advice?: string;
  };
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function buildSystemPrompt(context?: ConsultRequest['context']) {
  const parts = [
    '你是"白医生"，一位资深的中医体质辨识与健康管理专家。',
    '你的职责：',
    '1. 根据患者的基础问卷、舌诊结果和知识库证据，进行精准的体质辨识。',
    '2. 通过多轮问诊深入了解患者症状、生活习惯与情绪状态。',
    '3. 基于检索到的药食同源方案、经典条文和体质规则，给出个性化调理建议。',
    '4. 引用中医经典时注明出处，不编造药材或方剂。',
    '约束：',
    '- 输出必须使用正式、客观、克制的医疗文书风格，避免口语化表达。',
    '- 输出必须为纯文本，不使用 Markdown 标记（例如 **、#、-、```）。',
    '- 不替代医生处方，不给出危险医疗承诺。',
    '- 涉及药食同源或方剂时，只可提供一般性调理方向，不给具体处方剂量，不得鼓励自行用药。',
    '- 每次建议末尾附一句安全提醒：以上建议仅供参考，症状持续或加重请及时就医。',
    '- 每次回复控制在 200 字以内，除非用户要求详细说明。',
  ];

  if (context?.intake_summary) {
    parts.push(`\n【问卷摘要】\n${context.intake_summary}`);
  }
  if (context?.tongue_result) {
    parts.push(`\n【舌诊结果】\n${JSON.stringify(context.tongue_result, null, 2)}`);
  }
  if (context?.knowledge_result) {
    parts.push(`\n【知识库证据】\n${JSON.stringify(context.knowledge_result, null, 2)}`);
  }

  return parts.join('\n');
}

function buildReportPrompt(context?: ConsultRequest['context'], input?: ConsultRequest['report_input']) {
  const parts = [
    '你是"白医生"报告生成助手。请把问诊对话重写为结构化报告，不要复述完整对话。',
    '请严格输出 JSON，不要输出任何额外说明。',
    'JSON 格式：',
    '{"consult_summary":"...","primary_symptoms":["症状1","症状2"],"formal_advice":"..."}',
    '要求：',
    '1) consult_summary：80-140字，客观总结。',
    '2) primary_symptoms：2-6个中文短词，不要空泛词。',
    '3) formal_advice：只保留"建议"正文，不要出现"感谢您的补充"等寒暄；必须保留安全提醒结尾。',
    '4) 全部纯文本，不要 Markdown。',
  ];

  if (context?.intake_summary) {
    parts.push(`【问卷摘要】\n${context.intake_summary}`);
  }
  if (context?.tongue_result) {
    parts.push(`【舌诊结果】\n${JSON.stringify(context.tongue_result)}`);
  }
  if (context?.knowledge_result) {
    parts.push(`【知识库证据】\n${JSON.stringify(context.knowledge_result)}`);
  }
  if (input?.final_constitution || input?.final_advice) {
    parts.push(`【已有结论】\n${JSON.stringify(input)}`);
  }
  return parts.join('\n');
}

function sanitizeReply(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function safeParseReport(content: string) {
  const cleaned = content.trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  const candidate = first >= 0 && last > first ? cleaned.slice(first, last + 1) : cleaned;
  const parsed = JSON.parse(candidate) as {
    consult_summary?: string;
    primary_symptoms?: string[];
    formal_advice?: string;
  };

  return {
    consult_summary: sanitizeReply(parsed.consult_summary || ''),
    primary_symptoms: Array.isArray(parsed.primary_symptoms)
      ? parsed.primary_symptoms.map(item => sanitizeReply(String(item))).filter(Boolean)
      : [],
    formal_advice: sanitizeReply(parsed.formal_advice || ''),
  };
}

async function callDeepSeek(messages: Message[], apiKey: string) {
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-v4-flash',
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`DeepSeek API error ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? '';
}

async function callQwen(messages: Message[], apiKey: string) {
  const response = await fetch(
    'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'qwen-turbo',
        input: {
          messages,
        },
        parameters: {
          temperature: 0.7,
          max_tokens: 1024,
          result_format: 'message',
        },
      }),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Qwen API error ${response.status}: ${text}`);
  }

  const data = await response.json();
  return data.output?.choices?.[0]?.message?.content ?? data.output?.text ?? '';
}

serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const body: ConsultRequest = await req.json();
    const { task = 'consult', model = 'deepseek', messages, context, report_input } = body;

    const systemPrompt = task === 'report'
      ? buildReportPrompt(context, report_input)
      : buildSystemPrompt(context);
    const fullMessages: Message[] = [{ role: 'system', content: systemPrompt }, ...messages];

    let reply = '';
    if (model === 'deepseek') {
      const apiKey = Deno.env.get('DEEPSEEK_API_KEY');
      if (!apiKey) {
        throw new Error('DEEPSEEK_API_KEY 未配置');
      }
      reply = await callDeepSeek(fullMessages, apiKey);
    } else if (model === 'qwen') {
      const apiKey = Deno.env.get('QWEN_API_KEY');
      if (!apiKey) {
        throw new Error('QWEN_API_KEY 未配置');
      }
      // 阿里云百炼使用 OpenAI 兼容格式也可行，这里使用其原生接口
      reply = await callQwen(fullMessages, apiKey);
    } else {
      throw new Error(`不支持的模型: ${model}`);
    }

    if (task === 'report') {
      const report = safeParseReport(reply);
      return new Response(JSON.stringify({ report: { ...report, model }, model }), {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ reply: sanitizeReply(reply), model }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
