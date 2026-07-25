import { Clock, Scan, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ConstitutionChart } from './ConstitutionChart';
import { TongueDetectionsOverlay } from './TongueDetectionsOverlay';
import type { TongueResult } from '@/types/bailaishi';

interface AnalysisResultProps {
  result: TongueResult;
  imageSrc?: string | null;
}

export function AnalysisResult({ result, imageSrc }: AnalysisResultProps) {
  const { detected_count, detections, constitution, inference_ms } = result;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* 主体质结论 */}
      <div className="rounded-2xl bg-primary p-6 text-primary-foreground text-center">
        <p className="text-sm opacity-90 mb-2">本次舌诊主体质</p>
        <h2 className="font-heading text-3xl md:text-4xl font-semibold">{constitution.primary}</h2>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground/20 px-3 py-1 text-xs">
          <Clock className="h-3.5 w-3.5" />
          <span>分析耗时 {inference_ms.toFixed(1)} ms</span>
        </div>
      </div>

      {/* 体质评分 */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">体质分布</CardTitle>
        </CardHeader>
        <CardContent>
          <ConstitutionChart scores={constitution.scores} primary={constitution.primary} />
        </CardContent>
      </Card>

      {/* 舌象特征 */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <Scan className="h-5 w-5 text-primary" />
            舌象特征
            <Badge variant="secondary" className="ml-auto">
              共 {detected_count} 项
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {imageSrc && (
            <div className="mb-4">
              <TongueDetectionsOverlay imageSrc={imageSrc} detections={detections} />
            </div>
          )}

          {detections.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
              <AlertCircle className="h-10 w-10 mb-3 opacity-50" />
              <p>未检测到明显舌象特征</p>
              <p className="text-xs mt-1">建议重新拍摄清晰的舌象图片</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {detections.map((detection, index) => (
                <div
                  key={index}
                  className="flex items-start justify-between rounded-lg border border-border bg-muted/50 p-3"
                >
                  <div>
                    <p className="font-medium text-foreground">{detection.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      边框: [{detection.box?.join(', ') ?? '未标定'}]
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0">
                    {(detection.confidence * 100).toFixed(1)}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
