import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Send, Loader2, AlertCircle, ChevronRight, Settings, Bot, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useVisit } from '@/contexts/VisitContext';
import { consultAI, buildUserMessage, buildAssistantMessage, sanitizeAIText } from '@/services/aiConsult';
import { searchKnowledge } from '@/services/knowledge';
import { cn } from '@/lib/utils';
import type { AIModel, ConsultationMessage } from '@/types/bailaishi';

const modelOptions: { value: AIModel; label: string }[] = [
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'qwen', label: '通义千问' },
];

export default function Consult() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const {
    questionnaireSummary,
    tongueResult,
    knowledgeResult,
    setKnowledgeResult,
    aiModel,
    setAIModel,
    consultationMessages,
    addMessage,
  } = useVisit();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [consultationMessages]);

  // 进入页面时自动检索知识库并发送首轮系统上下文
  // 依赖 consultationMessages.length === 0 确保每次新问诊都从空白开始
  useEffect(() => {
    if (!tongueResult || consultationMessages.length > 0) return;

    const symptoms = extractSymptoms(questionnaireSummary);
    setKnowledgeLoading(true);
    searchKnowledge({
      constitution: tongueResult.constitution.primary,
      tongue_features: tongueResult.detections.map(d => d.name),
      symptoms,
      intake_summary: questionnaireSummary,
    })
      .then(result => {
        setKnowledgeResult(result);
        // 自动发起首轮 AI 问诊
        void startFirstRound(result);
      })
      .catch(err => {
        toast.error(err instanceof Error ? err.message : '知识库检索失败');
      })
      .finally(() => setKnowledgeLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tongueResult, consultationMessages.length]);

  function extractSymptoms(summary: string): string[] {
    const terms = ['失眠', '便秘', '腹泻', '口干', '畏寒', '多汗', '疲劳', '焦虑', '抑郁', '烦躁'];
    return terms.filter(t => summary.includes(t));
  }

  async function startFirstRound(knowledge: typeof knowledgeResult) {
    setLoading(true);
    setError(null);
    try {
      const reply = await consultAI({
        model: aiModel,
        messages: [],
        context: {
          intake_summary: questionnaireSummary,
          tongue_result: tongueResult ?? undefined,
          knowledge_result: knowledge ?? undefined,
        },
      });
      addMessage(buildAssistantMessage(reply || '您好，请问您还有哪些不适症状？'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 问诊失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage = buildUserMessage(text);
    addMessage(userMessage);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      // 构造历史消息（不包含系统消息，由 Edge Function 自动拼接）
      const history: ConsultationMessage[] = [...consultationMessages, userMessage];
      const reply = await consultAI({
        model: aiModel,
        messages: history,
        context: {
          intake_summary: questionnaireSummary,
          tongue_result: tongueResult ?? undefined,
          knowledge_result: knowledgeResult ?? undefined,
        },
      });
      addMessage(buildAssistantMessage(reply || '收到，请继续补充。'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 回复失败';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEnd = () => {
    navigate('/report');
  };

  return (
    <AppLayout title="AI 问诊">
      <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col gap-4 md:h-[calc(100vh-10rem)]">
        {/* 顶部工具栏 */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground hidden sm:inline">选择模型</span>
          </div>
          <Select value={aiModel} onValueChange={(v: AIModel) => setAIModel(v)}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {modelOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="secondary" onClick={handleEnd} disabled={loading}>
            结束问诊
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>

        {/* 聊天记录 */}
        <Card className="flex flex-1 flex-col overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
            {knowledgeLoading && consultationMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin" />
                <p className="mt-3 text-sm">正在检索知识库并准备问诊…</p>
              </div>
            )}

            {!isLoggedIn && (
              <div className="mb-4 rounded-lg bg-accent/10 p-3 text-sm text-accent-foreground">
                当前为匿名模式，问诊记录仅在当前会话有效，
                <Button variant="link" className="h-auto p-0" onClick={() => navigate('/login')}>
                  登录后可保存
                </Button>
              </div>
            )}

            <div className="space-y-4">
              {consultationMessages.map(msg => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex items-start gap-3',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {msg.role !== 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-none'
                        : 'bg-muted text-foreground rounded-bl-none'
                    )}
                  >
                    {msg.role === 'assistant' ? sanitizeAIText(msg.content) : msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-none bg-muted px-4 py-3 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    白医生思考中…
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* 输入区 */}
          <CardContent className="border-t border-border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="输入症状或回答…"
                disabled={loading || knowledgeLoading}
                className="flex-1"
              />
              <Button size="icon" onClick={() => void handleSend()} disabled={!input.trim() || loading}>
                <Send className="h-4 w-4" />
                <span className="sr-only">发送</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
