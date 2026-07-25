import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ConstitutionChartProps {
  scores: Record<string, number>;
  primary?: string;
  className?: string;
}

export function ConstitutionChart({ scores, primary, className }: ConstitutionChartProps) {
  const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);

  return (
    <div className={cn('space-y-3', className)}>
      {entries.map(([name, score]) => {
        const isPrimary = name === primary;
        return (
          <div key={name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className={cn('font-medium', isPrimary && 'text-accent font-semibold')}>
                {name}
                {isPrimary && <span className="ml-2 text-xs text-accent">主体质</span>}
              </span>
              <span className="text-muted-foreground">{score.toFixed(1)}%</span>
            </div>
            <Progress
              value={Math.min(Math.max(score, 0), 100)}
              className={cn('h-2', isPrimary ? '[&>div]:bg-accent' : '[&>div]:bg-primary/70')}
            />
          </div>
        );
      })}
    </div>
  );
}
