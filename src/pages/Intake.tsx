import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useVisit } from '@/contexts/VisitContext';
import { buildIntakeSummary } from '@/utils/intake';
import { toast } from 'sonner';
import type { IntakeData, IntakeQuestion } from '@/types/bailaishi';

const steps = ['基本信息', '生活习惯', '身心状态'];

const questions: IntakeQuestion[][] = [
  // 第1步：基本信息
  [
    {
      id: 'gender',
      text: '您的性别',
      type: 'radio',
      required: true,
      options: [
        { value: 'male', label: '男' },
        { value: 'female', label: '女' },
      ],
    },
    { id: 'age', text: '您的年龄', type: 'number', required: true, min: 1, max: 120 },
    { id: 'height', text: '您的身高（cm）', type: 'number', required: true, min: 50, max: 250 },
    { id: 'weight', text: '您的体重（kg）', type: 'number', required: true, min: 20, max: 300 },
  ],
  // 第2步：生活习惯
  [
    {
      id: 'sleepQuality',
      text: '您最近的睡眠质量如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'good', label: '良好' },
        { value: 'normal', label: '一般' },
        { value: 'poor', label: '较差' },
        { value: 'insomnia', label: '失眠' },
      ],
    },
    {
      id: 'appetite',
      text: '您最近的食欲状况如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'normal', label: '正常' },
        { value: 'good', label: '偏好' },
        { value: 'poor', label: '偏差' },
        { value: 'no_appetite', label: '无食欲' },
      ],
    },
    {
      id: 'dryMouth',
      text: '您是否有口干的感觉？',
      type: 'radio',
      required: true,
      options: [
        { value: 'none', label: '无' },
        { value: 'occasionally', label: '偶尔' },
        { value: 'often', label: '经常' },
        { value: 'severe', label: '严重' },
      ],
    },
    {
      id: 'coldAversion',
      text: '您平时是否怕冷？',
      type: 'radio',
      required: true,
      options: [
        { value: 'none', label: '不怕冷' },
        { value: 'mild', label: '轻度' },
        { value: 'moderate', label: '中度' },
        { value: 'severe', label: '重度' },
      ],
    },
    {
      id: 'sweating',
      text: '您的出汗情况如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'normal', label: '正常' },
        { value: 'less', label: '少汗' },
        { value: 'more', label: '多汗' },
        { value: 'night_sweat', label: '盗汗' },
      ],
    },
  ],
  // 第3步：身心状态
  [
    {
      id: 'emotion',
      text: '您最近的情绪状态如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'calm', label: '平和' },
        { value: 'anxious', label: '焦虑' },
        { value: 'depressed', label: '低落' },
        { value: 'irritable', label: '易怒' },
      ],
    },
    {
      id: 'fatigue',
      text: '您最近的疲劳程度（1-5分，5分最疲劳）',
      type: 'slider',
      required: true,
      min: 1,
      max: 5,
      step: 1,
    },
    {
      id: 'stool',
      text: '您最近的大便情况如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'normal', label: '正常' },
        { value: 'constipation', label: '便秘' },
        { value: 'diarrhea', label: '腹泻' },
        { value: 'irregular', label: '不规律' },
      ],
    },
    {
      id: 'urine',
      text: '您最近的小便情况如何？',
      type: 'radio',
      required: true,
      options: [
        { value: 'normal', label: '正常' },
        { value: 'frequent', label: '频多' },
        { value: 'less', label: '尿少' },
        { value: 'nocturia', label: '夜尿多' },
      ],
    },
  ],
];

export default function Intake() {
  const navigate = useNavigate();
  const { setIntake } = useVisit();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<IntakeData>({});
  const [errors, setErrors] = useState<Partial<Record<keyof IntakeData, string>>>({});

  const currentQuestions = questions[step];

  const validateStep = () => {
    const nextErrors: Partial<Record<keyof IntakeData, string>> = {};
    let valid = true;
    for (const q of currentQuestions) {
      if (q.required) {
        const value = data[q.id];
        if (value === undefined || value === null || value === ('' as IntakeData[keyof IntakeData])) {
          nextErrors[q.id] = '此项为必填';
          valid = false;
        }
        if (q.type === 'number') {
          const num = Number(value);
          if (Number.isNaN(num) || (q.min !== undefined && num < q.min) || (q.max !== undefined && num > q.max)) {
            nextErrors[q.id] = `请输入 ${q.min}-${q.max} 之间的数值`;
            valid = false;
          }
        }
      }
    }
    setErrors(nextErrors);
    return valid;
  };

  const handleNext = () => {
    if (!validateStep()) {
      toast.error('请完善必填项');
      return;
    }
    if (step < questions.length - 1) {
      setStep(s => s + 1);
    }
  };

  const handleSave = () => {
    if (!validateStep()) {
      toast.error('请完善必填项');
      return;
    }
    const summary = buildIntakeSummary(data);
    setIntake(data, summary.fullText);
    toast.success('问卷已保存');
    navigate('/tongue');
  };

  const updateField = (id: keyof IntakeData, value: IntakeData[keyof IntakeData]) => {
    setData(prev => ({ ...prev, [id]: value }));
    if (errors[id]) {
      setErrors(prev => ({ ...prev, [id]: undefined }));
    }
  };

  return (
    <AppLayout title="基础问卷">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* 步骤指示器 */}
        <div className="flex items-center justify-between rounded-xl bg-muted p-4">
          {steps.map((label, idx) => (
            <div key={label} className="flex flex-1 flex-col items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                  idx <= step ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground'
                }`}
              >
                {idx + 1}
              </div>
              <span className="hidden text-xs sm:block">{label}</span>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Stethoscope className="h-5 w-5 text-primary" />
              {steps[step]}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {currentQuestions.map(q => (
              <div key={q.id} className="space-y-2">
                <Label className="text-base font-medium">
                  {q.text}
                  {q.required && <span className="ml-1 text-destructive">*</span>}
                  {q.type === 'slider' && (
                    <span className="ml-2 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                      当前 {String(data[q.id] ?? q.min ?? 1)} 分
                    </span>
                  )}
                </Label>

                {q.type === 'radio' && q.options && (
                  <RadioGroup
                    value={String(data[q.id] ?? '')}
                    onValueChange={v => updateField(q.id, v as IntakeData[keyof IntakeData])}
                    className="grid grid-cols-2 gap-3 pt-1 md:grid-cols-4"
                  >
                    {q.options.map(opt => (
                      <div key={opt.value}>
                        <RadioGroupItem
                          value={opt.value}
                          id={`${q.id}-${opt.value}`}
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor={`${q.id}-${opt.value}`}
                          className="flex cursor-pointer items-center justify-center rounded-lg border border-border bg-background px-3 py-3 text-sm transition-colors hover:bg-muted peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 peer-data-[state=checked]:text-primary"
                        >
                          {opt.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {q.type === 'number' && (
                  <Input
                    type="number"
                    min={q.min}
                    max={q.max}
                    value={data[q.id] ?? ''}
                    onChange={e => updateField(q.id, Number(e.target.value))}
                    placeholder={`请输入 ${q.min}-${q.max}`}
                    className="max-w-xs"
                  />
                )}

                {q.type === 'slider' && (
                  <div className="space-y-2 pt-2">
                    <Slider
                      value={[Number(data[q.id] ?? q.min ?? 1)]}
                      onValueChange={([v]) => updateField(q.id, v)}
                      min={q.min ?? 1}
                      max={q.max ?? 5}
                      step={q.step ?? 1}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>轻度</span>
                      <span className="font-medium text-foreground">{String(data[q.id] ?? q.min ?? 1)} 分</span>
                      <span>重度</span>
                    </div>
                  </div>
                )}

                {errors[q.id] && <p className="text-xs text-destructive">{errors[q.id]}</p>}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 底部按钮 */}
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
            <ChevronLeft className="mr-2 h-4 w-4" />
            上一步
          </Button>

          {step < questions.length - 1 ? (
            <Button onClick={handleNext}>
              下一步
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSave}>
              保存并继续
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
