import { useMemo, useState } from 'react';
import type { TongueDetection } from '@/types/bailaishi';

interface TongueDetectionsOverlayProps {
  imageSrc: string;
  detections: TongueDetection[];
  className?: string;
}

const PALETTE = [
  '#22c55e',
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#a855f7',
  '#14b8a6',
  '#eab308',
  '#f97316',
];

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function pickColor(det: TongueDetection, index: number): string {
  const seed = Number.isFinite(det.class as number) ? Number(det.class) : index;
  const slot = Math.abs(seed) % PALETTE.length;
  return PALETTE[slot];
}

export function TongueDetectionsOverlay({ imageSrc, detections, className }: TongueDetectionsOverlayProps) {
  const [natural, setNatural] = useState({ width: 0, height: 0 });

  const overlays = useMemo(() => {
    if (!natural.width || !natural.height) return [];

    return detections
      .map((det, index) => {
        if (!det.box || det.box.length !== 4) return null;
        const [x1, y1, x2, y2] = det.box;
        const left = clampPercent((x1 / natural.width) * 100);
        const top = clampPercent((y1 / natural.height) * 100);
        const width = clampPercent(((x2 - x1) / natural.width) * 100);
        const height = clampPercent(((y2 - y1) / natural.height) * 100);
        if (width <= 0 || height <= 0) return null;

        return {
          id: `${det.name}_${index}`,
          name: det.name,
          confidence: det.confidence,
          color: pickColor(det, index),
          left,
          top,
          width,
          height,
        };
      })
      .filter(Boolean) as Array<{
      id: string;
      name: string;
      confidence: number;
      color: string;
      left: number;
      top: number;
      width: number;
      height: number;
    }>;
  }, [detections, natural.height, natural.width]);

  return (
    <div className={className ?? 'relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted md:aspect-video'}>
      <img
        src={imageSrc}
        alt="舌象"
        className="h-full w-full object-cover"
        onLoad={event => {
          setNatural({
            width: event.currentTarget.naturalWidth,
            height: event.currentTarget.naturalHeight,
          });
        }}
      />

      {overlays.map(item => (
        <div
          key={item.id}
          className="absolute rounded-sm"
          style={{
            left: `${item.left}%`,
            top: `${item.top}%`,
            width: `${item.width}%`,
            height: `${item.height}%`,
            border: `2px solid ${item.color}`,
            boxShadow: `0 0 0 1px rgba(0,0,0,0.35), 0 0 12px ${item.color}55`,
          }}
        >
          <span
            className="absolute -top-6 left-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
            style={{ backgroundColor: item.color }}
          >
            {item.name} {(item.confidence * 100).toFixed(0)}%
          </span>
        </div>
      ))}
    </div>
  );
}
