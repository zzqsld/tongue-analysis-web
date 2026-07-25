import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanLine, Loader2, AlertCircle, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/components/layouts/AppLayout';
import { ImageUploader } from '@/components/tongue/ImageUploader';
import { AnalysisResult } from '@/components/tongue/AnalysisResult';
import { useVisit } from '@/contexts/VisitContext';
import { diagnoseTongue } from '@/services/tongueDiagnosis';
import { toast } from 'sonner';
import type { TongueResult } from '@/types/bailaishi';
import type { ColorLevel } from '@/services/tongueDiagnosis';

export default function Tongue() {
  const navigate = useNavigate();
  const { setTongue, questionnaireSummary, resetConsult } = useVisit();
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TongueResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [colorLevel, setColorLevel] = useState<ColorLevel>(2);

  const handleAnalyze = async () => {
    if (!image) {
      toast.error('请先上传舌象图片');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const base64 = image.split(',')[1] ?? image;
      const diagnosis = await diagnoseTongue(base64, colorLevel);
      setResult(diagnosis);
      setTongue(image, diagnosis);
      toast.success('舌诊分析完成');
    } catch (err) {
      const message = err instanceof Error ? err.message : '分析失败，请稍后重试';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout title="舌诊采集">
      <div className="mx-auto max-w-3xl space-y-6">
        {!questionnaireSummary && (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-4 text-sm text-foreground">
              尚未填写基础问卷，
              <Button variant="link" className="h-auto p-0" onClick={() => navigate('/intake')}>
                去填写
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">上传舌象图片</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ImageUploader value={image} onChange={setImage} disabled={loading} />

            <div className="rounded-lg border border-border/70 bg-muted/40 p-3">
              <p className="mb-2 text-sm font-medium text-foreground">颜色增强等级</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={colorLevel === 1 ? 'default' : 'outline'}
                  onClick={() => setColorLevel(1)}
                  disabled={loading}
                >
                  1 轻度
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={colorLevel === 2 ? 'default' : 'outline'}
                  onClick={() => setColorLevel(2)}
                  disabled={loading}
                >
                  2 标准
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={colorLevel === 3 ? 'default' : 'outline'}
                  onClick={() => setColorLevel(3)}
                  disabled={loading}
                >
                  3 增强
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                光照复杂时建议先试 2 标准；偏暗或阴影明显可尝试 3 增强。
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              onClick={handleAnalyze}
              disabled={!image || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  分析中…
                </>
              ) : (
                <>
                  <ScanLine className="mr-2 h-5 w-5" />
                  开始舌诊分析
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {result && <AnalysisResult result={result} imageSrc={image} />}

        {result && (
          <div className="flex justify-end">
            <Button size="lg" onClick={() => { resetConsult(); navigate('/consult'); }}>
              继续 AI 问诊
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        )}

        {!result && !loading && (
          <Card className="bg-muted/50 border-none">
            <CardContent className="py-5 text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-2">拍摄建议</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>在自然光线下拍摄，避免强光或昏暗环境</li>
                <li>舌头自然伸出，尽量居中、清晰、无遮挡</li>
                <li>避免刚进食、刷牙后立即拍摄</li>
                <li>分析结果仅供参考，不能替代专业医疗诊断</li>
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
