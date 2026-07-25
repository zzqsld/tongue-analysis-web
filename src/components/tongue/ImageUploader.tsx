import { useCallback, useRef, useState } from 'react';
import { Upload, Camera, X, ImageIcon } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { CameraCapture } from '@/components/tongue/CameraCapture';
import { cn } from '@/lib/utils';

interface ImageUploaderProps {
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}

export function ImageUploader({ value, onChange, disabled }: ImageUploaderProps) {
  const [cameraOpen, setCameraOpen] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        onChange(reader.result as string);
      };
      reader.readAsDataURL(file);
    },
    [onChange]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        handleFile(acceptedFiles[0]);
      }
    },
    [handleFile]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    disabled,
    noClick: true,
    noKeyboard: true,
  });

  if (value) {
    return (
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl border border-border bg-muted">
        <img src={value} alt="舌象预览" className="h-full w-full object-contain" />
        <Button
          type="button"
          variant="destructive"
          size="icon"
          className="absolute right-2 top-2 h-8 w-8 rounded-full shadow-sm"
          onClick={() => onChange(null)}
          disabled={disabled}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">删除图片</span>
        </Button>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        'relative flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-border bg-muted/50 p-8 text-center transition-colors',
        isDragActive && 'border-primary bg-primary/5',
        disabled && 'opacity-60'
      )}
    >
      <input {...getInputProps()} />

      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-background text-muted-foreground shadow-sm">
        <Upload className="h-7 w-7" />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {isDragActive ? '松开以上传舌象图片' : '点击或拖拽上传舌象图片'}
        </p>
        <p className="text-xs text-muted-foreground">支持 JPG、PNG 格式，建议拍摄清晰舌象</p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={open} disabled={disabled}>
          <ImageIcon className="mr-2 h-4 w-4" />
          从相册选择
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCameraOpen(true)}
          disabled={disabled}
        >
          <Camera className="mr-2 h-4 w-4" />
          拍照
        </Button>
      </div>

      <CameraCapture
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={imageDataUrl => onChange(imageDataUrl)}
      />
    </div>
  );
}
