/**
 * 舌诊 AI 返回的检测目标
 */
export interface TongueDetection {
  /** 类别 ID */
  class: number;
  /** 类别中文名，如"白苔舌" */
  name: string;
  /** 置信度 0~1 */
  confidence: number;
  /** 边框像素坐标 [x1, y1, x2, y2] */
  box: [number, number, number, number];
}

/**
 * 舌诊 AI 返回的体质分析
 */
export interface TongueConstitution {
  /** 主体质，如"阳虚质" */
  primary: string;
  /** 各体质百分比/分数 */
  scores: Record<string, number>;
}

/**
 * 舌诊 AI 完整返回结果
 */
export interface TongueDiagnosisResult {
  /** 检测到的目标数量 */
  detected_count: number;
  /** 舌象特征列表 */
  detections: TongueDetection[];
  /** 体质分析 */
  constitution: TongueConstitution;
  /** 推理耗时（毫秒） */
  inference_ms: number;
}

/**
 * 单条分析记录
 */
export interface AnalysisRecord {
  /** 记录唯一 ID */
  id: string;
  /** 用户 ID */
  userId: string;
  /** 分析时间 ISO 字符串 */
  createdAt: string;
  /** 舌象图片 Data URL */
  image: string;
  /** 分析结果 */
  result: TongueDiagnosisResult;
  /** 主体质（从 result 中提取，便于展示/筛选） */
  primaryConstitution: string;
  /** 检测到的舌象特征名称列表 */
  featureNames: string[];
  /** 备注（可选） */
  note?: string;
}

/**
 * 历史记录筛选条件
 */
export interface HistoryFilters {
  /** 关键词搜索（主体质、特征名） */
  keyword: string;
  /** 开始日期 ISO 字符串 */
  startDate?: string;
  /** 结束日期 ISO 字符串 */
  endDate?: string;
  /** 主体质筛选 */
  constitution?: string;
}

/**
 * 登录用户信息
 */
export interface AuthUser {
  id: string;
  username: string;
  /** 是否为匿名访客 */
  isAnonymous?: boolean;
}
