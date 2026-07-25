import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Stethoscope, Utensils, BookOpen, AlertTriangle, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { getVisitRecordById } from '@/services/visitRecords';
import { extractFormalAdvice, sanitizeAIText } from '@/services/aiConsult';
import type { VisitRecord } from '@/types/bailaishi';
import { TongueDetectionsOverlay } from '@/components/tongue/TongueDetectionsOverlay';

function toPercent(value: number): number {
  return value <= 1 ? Math.round(value * 100) : Math.round(value);
}

function buildConsultBrief(record: VisitRecord): string {
  if (record.ai_summary?.trim() && !record.ai_summary.includes('用户：') && !record.ai_summary.includes('AI：')) {
    return sanitizeAIText(record.ai_summary);
  }
  const userRounds = record.consultation_messages.filter(m => m.role === 'user').length;
  const text = record.consultation_messages
    .filter(m => m.role === 'user')
    .map(m => sanitizeAIText(m.content))
    .join('；');
  const focus = ['失眠', '口干', '畏寒', '多汗', '焦虑', '疲劳', '便秘', '腹泻', '痰'].filter(k => text.includes(k));
  return [
    `本次问诊完成 ${userRounds} 轮用户反馈。`,
    `主要关注症状：${focus.length > 0 ? focus.join('、') : '信息已记录，建议后续复诊持续补充'}。`,
    '本页展示结构化摘要，不直接展示完整对话内容。',
  ].join('\n');
}

export default function ResultDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isLoggedIn, loading: authLoading } = useAuth();
  const [record, setRecord] = useState<VisitRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || authLoading) return;
    setLoading(true);
    getVisitRecordById(user.id, !isLoggedIn, id)
      .then(data => setRecord(data))
      .finally(() => setLoading(false));
  }, [user, isLoggedIn, authLoading, id]);

  return (
    <AppLayout title="报告详情">
      <div className="space-y-5">
        <Button variant="ghost" size="sm" className="-ml-3" onClick={() => navigate('/history')}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          返回历史记录
        </Button>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mb-3" />
            <p>加载中...</p>
          </div>
        ) : !record ? (
          <div className="rounded-xl border border-border bg-muted/50 p-10 text-center text-muted-foreground">
            <p>记录不存在或已被删除</p>
            <Button variant="link" onClick={() => navigate('/history')}>
              返回历史记录
            </Button>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-semibold tracking-tight">问诊报告</h1>
              <p className="text-sm text-muted-foreground">
                {new Date(record.created_at).toLocaleString('zh-CN')}
              </p>
            </div>

            <Card className="border-amber-300 bg-amber-50/70">
              <CardContent className="flex items-start gap-3 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">安全警示</p>
                  <p>药食同源与方剂信息仅作参考，不能替代临床诊断与处方；如症状持续或加重，请及时就医。</p>
                </div>
              </CardContent>
            </Card>

            {/* 基础信息 */}
            <Card>
              <CardHeader><CardTitle className="text-lg">基础信息</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm md:grid-cols-5">
                <div>
                  <p className="text-muted-foreground">姓名</p>
                  <p className="font-medium">{isLoggedIn ? user.username : '访客'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">性别</p>
                  <p className="font-medium">{record.intake_data?.gender === 'male' ? '男' : record.intake_data?.gender === 'female' ? '女' : '未填'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">年龄</p>
                  <p className="font-medium">{record.intake_data?.age ? `${record.intake_data.age} 岁` : '未填'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">身高</p>
                  <p className="font-medium">{record.intake_data?.height ? `${record.intake_data.height} cm` : '未填'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">体重</p>
                  <p className="font-medium">{record.intake_data?.weight ? `${record.intake_data.weight} kg` : '未填'}</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ClipboardList className="h-5 w-5 text-primary" />
                    问卷摘要
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {record.questionnaire_summary || '未填写问卷'}
                  </p>
                </CardContent>
              </Card>

              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Stethoscope className="h-5 w-5 text-primary" />
                    舌诊结果
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {record.tongue_image && (
                    <TongueDetectionsOverlay
                      imageSrc={record.tongue_image}
                      detections={record.tongue_result?.detections ?? []}
                    />
                  )}
                  {record.tongue_result ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">主体质</span>
                        <Badge variant="secondary">{record.tongue_result.constitution.primary}</Badge>
                        <span className="text-sm font-semibold">
                          {toPercent(
                            Number(
                              record.tongue_result.constitution.scores?.[record.tongue_result.constitution.primary] ?? 0
                            )
                          )}
                          /100
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {record.tongue_result.detections.map(d => (
                          <Badge key={d.name} variant="outline">{d.name} {(d.confidence * 100).toFixed(0)}%</Badge>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">未进行舌诊分析</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {record.knowledge_result && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <BookOpen className="h-5 w-5 text-primary" />
                    知识库证据
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {record.knowledge_result.constitution_rules.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-medium">体质规则</h4>
                      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {record.knowledge_result.constitution_rules.slice(0, 2).map(r => (
                          <li key={r.id}>{r.rule_name}：{r.lifestyle_advice}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {record.knowledge_result.food_therapy.length > 0 && (
                    <div>
                      <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <Utensils className="h-4 w-4" /> 药食同源
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {record.knowledge_result.food_therapy.slice(0, 5).map(f => (
                          <Badge key={f.id} variant="outline">{f.name}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {record.consultation_messages.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-lg">问诊摘要（结构化）</CardTitle></CardHeader>
                <CardContent>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                    {buildConsultBrief(record)}
                  </p>
                </CardContent>
              </Card>
            )}

            <Card className="border-primary/20 bg-primary/5">
              <CardHeader><CardTitle className="text-lg">最终建议</CardTitle></CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{extractFormalAdvice(record.final_advice || '无建议')}</p>
                <Separator className="my-4" />
                <p className="text-xs text-muted-foreground">
                  免责声明：以上结果由 AI 根据问卷、舌象与知识库生成，仅供参考，不能替代专业医师诊断。
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
