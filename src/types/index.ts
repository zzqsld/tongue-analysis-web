export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

// 白医生中医 AI 助手核心类型
export * from './bailaishi';
