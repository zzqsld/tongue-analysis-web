import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home,
  History,
  Save,
  Loader2,
  Stethoscope,
  Utensils,
  BookOpen,
  AlertTriangle,
  ClipboardList,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useVisit } from '@/contexts/VisitContext';
import { createVisitRecord, queryVisitRecords } from '@/services/visitRecords';
import {
  extractFormalAdvice,
  generateStructuredReport,
  sanitizeAIText,
} from '@/services/aiConsult';
import { toast } from 'sonner';
import { buildIntakeSummary } from '@/utils/intake';
import type { IntakeData, ConsultationMessage, TongueResult, VisitRecord } from '@/types/bailaishi';
import { TongueDetectionsOverlay } from '@/components/tongue/TongueDetectionsOverlay';

type HistoryInsight = {
  total: number;
  latestConstitution?: string;
  constitutionKinds: number;
};

function toPercent(value: number): number {
  return value <= 1 ? Math.round(value * 100) : Math.round(value);
}

function buildQuestionnaireScore(intake?: IntakeData | null, bmi?: number): number | null {
  if (!intake) return null;
  let penalty = 0;
  if (intake.sleepQuality === 'poor') penalty += 15;
  if (intake.sleepQuality === 'insomnia') penalty += 25;
  if (intake.appetite === 'poor') penalty += 10;
  if (intake.appetite === 'no_appetite') penalty += 18;
  if (intake.dryMouth === 'occasionally') penalty += 2;
  if (intake.dryMouth === 'often') penalty += 5;
  if (intake.dryMouth === 'severe') penalty += 8;
  if (intake.coldAversion === 'mild') penalty += 3;
  if (intake.coldAversion === 'moderate') penalty += 6;
  if (intake.coldAversion === 'severe') penalty += 10;
  if (intake.sweating === 'less') penalty += 3;
  if (intake.sweating === 'more') penalty += 5;
  if (intake.sweating === 'night_sweat') penalty += 8;
  if (intake.emotion === 'anxious') penalty += 8;
  if (intake.emotion === 'depressed') penalty += 8;
  if (intake.emotion === 'irritable') penalty += 6;
  if (intake.stool === 'irregular') penalty += 5;
  if (intake.stool === 'constipation' || intake.stool === 'diarrhea') penalty += 8;
  if (intake.urine === 'frequent') penalty += 4;
  if (intake.urine === 'less') penalty += 5;
  if (intake.urine === 'nocturia') penalty += 6;
  if (intake.fatigue) penalty += Math.max(0, intake.fatigue - 1) * 4;
  if (bmi !== undefined) {
    if (bmi >= 30) penalty += 18;
    else if (bmi >= 28) penalty += 12;
    else if (bmi >= 24) penalty += 6;
    else if (bmi < 18.5) penalty += 8;
  }
  return Math.max(30, 100 - penalty);
}

function buildConsultBrief(messages: ConsultationMessage[]): string {
  if (messages.length === 0) return '未进行 AI 问诊。';
  const userInputs = messages.filter(m => m.role === 'user').map(m => sanitizeAIText(m.content));
  const terms = [
    '失眠', '口干', '畏寒', '多汗', '焦虑', '疲劳', '便秘', '腹泻', '痰', '食欲',
    '腹胀', '胃胀', '反酸', '心悸', '头晕', '乏力', '怕冷', '口苦', '口臭', '咽干',
    '胸闷', '气短', '失眠多梦', '盗汗', '夜尿', '便溏', '恶心', '嗳气',
  ];
  const found = terms.filter(term => userInputs.some(t => t.includes(term)));
  const symptomText = found.length > 0 ? found.join('、') : '症状信息待持续补充';
  const rounds = userInputs.length;
  return [
    `本次 AI 问诊共完成 ${rounds} 轮用户反馈。`,
    `已识别的主要关注症状包括：${symptomText}。`,
    '本报告仅保留结构化结论，不展示完整对话原文，以保护信息简洁性与可读性。',
  ].join('\n');
}

function pickPrimaryScore(tongue?: TongueResult | null): number | null {
  if (!tongue) return null;
  const entries = Object.entries(tongue.constitution.scores ?? {});
  if (entries.length === 0) return null;
  const target = entries.find(([k]) => k === tongue.constitution.primary) ?? entries[0];
  return toPercent(Number(target[1] ?? 0));
}

export default function Report() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const {
    intake,
    questionnaireSummary,
    tongueImage,
    tongueResult,
    knowledgeResult,
    consultationMessages,
    aiSummary,
    finalConstitution,
    finalAdvice,
    aiModel,
    setConsultSummary,
    setFinalResult,
  } = useVisit();

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [historyInsight, setHistoryInsight] = useState<HistoryInsight | null>(null);
  const [reportBuilding, setReportBuilding] = useState(false);

  useEffect(() => {
    if (!finalConstitution && tongueResult) {
      const constitution = tongueResult.constitution.primary;
      const lastAssistant = [...consultationMessages].reverse().find(m => m.role === 'assistant');
      const advice = sanitizeAIText(lastAssistant?.content ?? '') || '建议结合饮食与作息调理，必要时进行中医面诊评估。';
      setFinalResult(constitution, advice);
    }
    if ((!aiSummary || aiSummary.includes('用户：') || aiSummary.includes('AI：')) && consultationMessages.length > 0) {
      setConsultSummary(buildConsultBrief(consultationMessages));
    }
  }, [finalConstitution, tongueResult, consultationMessages, aiSummary, setFinalResult, setConsultSummary]);

  useEffect(() => {
    if (consultationMessages.length === 0 || reportBuilding) return;
    const needSummary = !aiSummary || aiSummary.includes('症状信息待持续补充') || aiSummary.includes('用户：') || aiSummary.includes('AI：');
    const needAdvice = !finalAdvice || finalAdvice.includes('感谢您的补充');
    if (!needSummary && !needAdvice) return;

    const reportModel = aiModel === 'deepseek' ? 'qwen' : 'deepseek';
    setReportBuilding(true);
    generateStructuredReport({
      model: reportModel,
      messages: consultationMessages,
      context: {
        intake_summary: questionnaireSummary,
        tongue_result: tongueResult ?? undefined,
        knowledge_result: knowledgeResult ?? undefined,
      },
      finalConstitution: finalConstitution || tongueResult?.constitution.primary,
      finalAdvice,
    })
      .then(report => {
        const symptomText = report.primary_symptoms.length > 0 ? report.primary_symptoms.join('、') : '症状信息待持续补充';
        const summary = [
          report.consult_summary,
          `已识别的主要关注症状：${symptomText}。`,
        ].filter(Boolean).join('\n');
        if (summary) {
          setConsultSummary(summary);
        }
        if (report.formal_advice) {
          setFinalResult(finalConstitution || tongueResult?.constitution.primary || '', report.formal_advice);
        }
      })
      .catch(err => {
        toast.warning(err instanceof Error ? err.message : '结构化报告生成失败，已使用本地摘要逻辑');
      })
      .finally(() => setReportBuilding(false));
  }, [
    aiModel,
    aiSummary,
    consultationMessages,
    finalAdvice,
    finalConstitution,
    knowledgeResult,
    questionnaireSummary,
    reportBuilding,
    setConsultSummary,
    setFinalResult,
    tongueResult,
  ]);

  useEffect(() => {
    if (!isLoggedIn || !user?.id) {
      setHistoryInsight(null);
      return;
    }
    queryVisitRecords(user.id, false, {
      keyword: '',
      startDate: '',
      endDate: '',
      constitution: '',
    })
      .then(records => {
        const constitutionKinds = new Set(records.map(r => r.final_constitution).filter(Boolean)).size;
        setHistoryInsight({
          total: records.length,
          latestConstitution: records[0]?.final_constitution,
          constitutionKinds,
        });
      })
      .catch(() => {
        setHistoryInsight(null);
      });
  }, [isLoggedIn, user?.id, saved]);

  const handleSave = async () => {
    if (!user) {
      toast.error('请先登录');
      navigate('/login');
      return;
    }
    if (!intake || !tongueResult) {
      toast.error('缺少问诊数据');
      return;
    }

    setSaving(true);
    try {
      const record: Omit<VisitRecord, 'id' | 'user_id' | 'created_at'> = {
        intake_data: intake,
        questionnaire_summary: questionnaireSummary,
        tongue_image: tongueImage ?? undefined,
        tongue_result: tongueResult,
        knowledge_result: knowledgeResult ?? undefined,
        consultation_messages: consultationMessages,
        ai_summary: aiSummary || buildConsultBrief(consultationMessages),
        final_constitution: finalConstitution || tongueResult.constitution.primary,
        final_advice: extractFormalAdvice(finalAdvice || '建议规律作息、均衡饮食，必要时面诊中医师。'),
      };
      await createVisitRecord(user.id, !isLoggedIn, record);
      setSaved(true);
      if (isLoggedIn) {
        toast.success('记录已保存到云端');
      } else {
        toast.success('记录已保存到本设备，登录后可同步到云端');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const { bmi } = intake ? buildIntakeSummary(intake) : { bmi: undefined };
  const constitution = tongueResult?.constitution.primary;
  const questionnaireScore = useMemo(() => buildQuestionnaireScore(intake, bmi), [intake, bmi]);
  const tongueScore = useMemo(() => pickPrimaryScore(tongueResult), [tongueResult]);
  const sortedTongueScores = useMemo(
    () => Object.entries(tongueResult?.constitution.scores ?? {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 3),
    [tongueResult]
  );

  return (
    <AppLayout title="问诊报告">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">中医体质综合评估报告</h1>
            <p className="text-sm text-muted-foreground">
              本报告基于问卷、舌诊、知识库与 AI 问诊生成，结论仅作健康管理参考。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => void handleSave()} disabled={saving || saved}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {saved ? '已保存' : isLoggedIn ? '保存记录' : '保存到本设备'}
            </Button>
            {!isLoggedIn && (
              <Button variant="outline" onClick={() => navigate('/login')}>
                登录同步云端
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/')}>
              <Home className="mr-2 h-4 w-4" />
              首页
            </Button>
          </div>
        </div>

        <Card className="border-amber-300 bg-amber-50/70">
          <CardContent className="flex items-start gap-3 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">安全警示</p>
              <p>
                涉及药食同源、方剂和代茶饮的内容仅供参考，不能替代执业医师辨证与处方。孕期、慢病用药期、过敏体质及症状加重者，请先就医。
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">基础信息</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm md:grid-cols-5">
            <div>
              <p className="text-muted-foreground">姓名</p>
              <p className="font-medium">{isLoggedIn ? user.username : '访客'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">性别</p>
              <p className="font-medium">{intake?.gender === 'male' ? '男' : intake?.gender === 'female' ? '女' : '未填'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">年龄</p>
              <p className="font-medium">{intake?.age ? `${intake.age} 岁` : '未填'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">身高</p>
              <p className="font-medium">{intake?.height ? `${intake.height} cm` : '未填'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">体重 / BMI</p>
              <p className="font-medium">{intake?.weight ? `${intake.weight} kg` : '未填'} {bmi ? ` / ${bmi}` : ''}</p>
            </div>
          </CardContent>
        </Card>

        {isLoggedIn && historyInsight && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="h-5 w-5 text-primary" />
                阶段记录概览
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
              <p>累计问诊记录：<span className="font-semibold">{historyInsight.total}</span> 次</p>
              <p>最近一次体质：<span className="font-semibold">{historyInsight.latestConstitution ?? '暂无'}</span></p>
              <p>历史体质类型：<span className="font-semibold">{historyInsight.constitutionKinds}</span> 类</p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ClipboardList className="h-5 w-5 text-primary" />
                问卷评估
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {questionnaireSummary || '未填写问卷'}
              </p>
              <p className="text-sm">
                问卷平衡度评分：
                <span className="ml-1 font-semibold">{questionnaireScore ?? '--'} / 100</span>
              </p>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Stethoscope className="h-5 w-5 text-primary" />
                舌诊评估
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {tongueImage && (
                <TongueDetectionsOverlay
                  imageSrc={tongueImage}
                  detections={tongueResult?.detections ?? []}
                />
              )}
              {tongueResult ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">主体质</span>
                    <Badge variant="secondary">{constitution}</Badge>
                    <span className="text-sm font-semibold">{tongueScore ?? '--'} / 100</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sortedTongueScores.map(([name, score]) => (
                      <Badge key={name} variant="outline">
                        {name} {toPercent(Number(score))}%
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    推理耗时 {tongueResult.inference_ms.toFixed(0)} ms
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">未进行舌诊分析</p>
              )}
            </CardContent>
          </Card>
        </div>

        {knowledgeResult && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="h-5 w-5 text-primary" />
                知识库证据
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {knowledgeResult.constitution_rules.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium">体质规则</h4>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {knowledgeResult.constitution_rules.slice(0, 2).map(r => (
                      <li key={r.id}>{r.rule_name}：{r.lifestyle_advice}</li>
                    ))}
                  </ul>
                </div>
              )}
              {knowledgeResult.food_therapy.length > 0 && (
                <div>
                  <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
                    <Utensils className="h-4 w-4" />
                    药食同源参考项
                  </h4>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {knowledgeResult.food_therapy.slice(0, 5).map(f => (
                      <Badge key={f.id} variant="outline">{f.name}</Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    以下项目仅用于饮食调理方向参考，请勿替代正规医疗诊疗与处方。
                  </p>
                </div>
              )}
              {knowledgeResult.classics.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium">经典引用</h4>
                  <blockquote className="border-l-4 border-primary/30 pl-3 text-sm italic text-muted-foreground">
                    {knowledgeResult.classics[0].content.slice(0, 120)}…
                    <span className="ml-1 not-italic text-xs">《{knowledgeResult.classics[0].book}》</span>
                  </blockquote>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              问诊摘要（结构化）
              {reportBuilding && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
              {aiSummary || buildConsultBrief(consultationMessages)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">正式建议</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
              {extractFormalAdvice(finalAdvice || '请继续完成 AI 问诊以生成建议。')}
            </p>
            <Separator className="my-4" />
            <p className="text-xs text-muted-foreground">
              免责声明：本报告由 AI 结合结构化数据自动生成，仅供健康管理参考，不能替代执业医师面对面诊疗。
            </p>
          </CardContent>
        </Card>

        <div className="flex justify-between">
          <Button variant="outline" onClick={() => navigate('/consult')}>
            返回问诊
          </Button>
          <Button variant="outline" onClick={() => navigate('/history')}>
            查看历史
            <History className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
