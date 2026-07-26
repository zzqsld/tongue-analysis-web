import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, SwitchCamera, X, Aperture } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface CameraCaptureProps {
  open: boolean;
  onClose: () => void;
  onCapture: (imageDataUrl: string) => void;
}

type FacingMode = 'environment' | 'user';

/**
 * 摄像头拍摄组件
 * - 支持桌面/手机摄像头实时预览
 * - 手机端支持切换前后摄像头
 * - 拍摄后返回 Base64 图片数据
 */
export function CameraCapture({ open, onClose, onCapture }: CameraCaptureProps) {
  const isMobile = useIsMobile();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setError(null);
    setLoading(true);

    try {
      // 优先尝试指定 facingMode；部分浏览器不支持 exact 约束，会回退
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: isMobile ? { ideal: facingMode } : facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);

      if (message.includes('Permission denied') || message.includes('NotAllowedError')) {
        setError('需要摄像头权限才能拍照，请在浏览器设置中允许访问摄像头');
      } else if (message.includes('NotFoundError') || message.includes('DevicesNotFoundError')) {
        setError('未检测到可用摄像头，请使用上传或相册选择功能');
      } else if (message.includes('NotReadableError') || message.includes('TrackStartError')) {
        setError('摄像头正被其他应用占用，请关闭后重试');
      } else {
        setError('摄像头启动失败，请稍后重试或使用其他方式上传图片');
      }
      stopCamera();
    } finally {
      setLoading(false);
    }
  }, [facingMode, isMobile, stopCamera]);

  const switchCamera = useCallback(() => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  }, []);

  const handleCapture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 前置摄像头需要水平翻转绘制，保证预览与实际一致
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    onCapture(dataUrl);
    stopCamera();
    onClose();
  }, [facingMode, onCapture, onClose, stopCamera]);

  useEffect(() => {
    if (open) {
      void startCamera();
    } else {
      stopCamera();
      setError(null);
    }

    return () => {
      stopCamera();
    };
  }, [open, facingMode, startCamera, stopCamera]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/10"
          onClick={() => {
            stopCamera();
            onClose();
          }}
        >
          <X className="h-6 w-6" />
          <span className="sr-only">关闭</span>
        </Button>
        <span className="text-sm font-medium">拍摄舌象</span>
        <div className="h-10 w-10" />
      </div>

      {/* 预览区 */}
      <div className="relative flex-1 overflow-hidden">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-white">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <p className="mt-3 text-sm">正在启动摄像头...</p>
          </div>
        )}

        {error ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
            <Camera className="mb-4 h-12 w-12 text-white/60" />
            <p className="text-base font-medium">无法使用摄像头</p>
            <p className="mt-2 max-w-xs text-sm text-white/70">{error}</p>
            <Button
              variant="ghost"
              className="mt-6 border border-white/60 text-white hover:bg-white/10 hover:text-white"
              onClick={() => void startCamera()}
            >
              重试
            </Button>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cn(
              'h-full w-full object-cover',
              facingMode === 'user' && 'scale-x-[-1]'
            )}
          />
        )}

        {/* 切换摄像头：悬浮在预览区右侧垂直居中，避开顶部系统按钮区域 */}
        {isMobile && !error && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/40 text-white hover:bg-black/60"
            onClick={switchCamera}
          >
            <SwitchCamera className="h-6 w-6" />
            <span className="sr-only">切换摄像头</span>
          </Button>
        )}
      </div>

      {/* 底部拍摄栏 */}
      <div className="flex items-center justify-center px-6 py-6">
        <Button
          variant="outline"
          size="icon"
          className="h-16 w-16 rounded-full border-4 border-white/80 bg-white text-black hover:bg-white/90"
          onClick={handleCapture}
          disabled={!!error || loading}
        >
          <Aperture className="h-7 w-7" />
          <span className="sr-only">拍照</span>
        </Button>
      </div>
    </div>
  );
}
