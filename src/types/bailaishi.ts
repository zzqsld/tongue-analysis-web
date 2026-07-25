/**
 * 白医生中医 AI 助手核心类型定义
 */

export type Gender = 'male' | 'female';

/** 基础问卷数据 */
export interface IntakeData {
  gender?: Gender;
  age?: number;
  height?: number; // cm
  weight?: number; // kg
  sleepQuality?: 'good' | 'normal' | 'poor' | 'insomnia';
  appetite?: 'normal' | 'good' | 'poor' | 'no_appetite';
  dryMouth?: 'none' | 'occasionally' | 'often' | 'severe';
  coldAversion?: 'none' | 'mild' | 'moderate' | 'severe';
  sweating?: 'normal' | 'less' | 'more' | 'night_sweat';
  emotion?: 'calm' | 'anxious' | 'depressed' | 'irritable';
  fatigue?: number; // 1-5
  stool?: 'normal' | 'constipation' | 'diarrhea' | 'irregular';
  urine?: 'normal' | 'frequent' | 'less' | 'nocturia';
}

/** 问卷问题定义 */
export interface IntakeQuestion {
  id: keyof IntakeData;
  text: string;
  type: 'radio' | 'number' | 'slider';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
}

/** 问卷摘要 */
export interface IntakeSummary {
  gender?: string;
  age?: number;
  bmi?: number;
  highlights: string[];
  fullText: string;
}

/** 舌象检测结果单项 */
export interface TongueDetection {
  class?: number;
  name: string;
  confidence: number;
  box?: [number, number, number, number];
}

/** 体质评分 */
export interface ConstitutionScores {
  [constitution: string]: number;
}

/** 舌诊结果 */
export interface TongueResult {
  detected_count: number;
  detections: TongueDetection[];
  constitution: {
    primary: string;
    scores: ConstitutionScores;
  };
  inference_ms: number;
}

/** AI 模型选择 */
export type AIModel = 'deepseek' | 'qwen';

/** 问诊消息 */
export interface ConsultationMessage {
  id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  createdAt: string;
}

/** 知识库检索结果 */
export interface KnowledgeResult {
  constitution_rules: ConstitutionRule[];
  food_therapy: FoodTherapy[];
  formulas: Formula[];
  herb_symptom_map: HerbSymptomMap[];
  herbs: Herb[];
  classics: Classic[];
}

export interface ConstitutionRule {
  id: number;
  constitution: string;
  tongue_features?: string[];
  face_color?: string;
  symptoms?: string[];
  food_therapy_ids?: number[];
  lifestyle_advice?: string;
  herbs_advice?: string;
  rule_name: string;
  secondary_symptoms?: string[];
  follow_up_questions?: string[];
  herb_recommendations?: string[];
  confidence_weight?: number;
}

export interface FoodTherapy {
  id: number;
  constitution: string;
  category?: string;
  name: string;
  ingredients?: string;
  method?: string;
  effect?: string;
  contraindication?: string;
  source?: string;
  daily_advice?: string;
}

export interface Formula {
  id: number;
  name: string;
  ingredients?: string;
  ingredient_details?: { name: string; dosage?: string; role?: string }[];
  effect?: string;
  indications?: string;
  usage?: string;
  source?: string;
  related_constitution?: string;
}

export interface HerbSymptomMap {
  id: number;
  herb_name?: string;
  symptom?: string;
  relation_type?: string;
  confidence?: number;
}

export interface Herb {
  id: number;
  name: string;
  alias?: string;
  category?: string;
  nature?: string;
  taste?: string;
  meridian?: string;
  functions?: string;
  indications?: string;
  dosage?: string;
  contraindication?: string;
  source?: string;
}

export interface Classic {
  id: number;
  book: string;
  chapter?: string;
  paragraph?: string;
  content: string;
  keywords?: string;
  source?: string;
}

/** 完整问诊记录 */
export interface VisitRecord {
  id: string;
  user_id: string;
  created_at: string;
  intake_data: IntakeData;
  questionnaire_summary?: string;
  tongue_image?: string;
  tongue_result?: TongueResult;
  knowledge_result?: KnowledgeResult;
  consultation_messages: ConsultationMessage[];
  ai_summary?: string;
  final_constitution?: string;
  final_advice?: string;
}

/** 历史记录筛选条件 */
export interface HistoryFilters {
  keyword: string;
  startDate: string;
  endDate: string;
  constitution: string;
}

/** AI 问诊请求参数 */
export interface AIConsultParams {
  model: AIModel;
  messages: ConsultationMessage[];
  context?: {
    intake_summary?: string;
    tongue_result?: TongueResult;
    knowledge_result?: KnowledgeResult;
  };
}

/** 知识库检索请求参数 */
export interface KnowledgeSearchParams {
  constitution?: string;
  tongue_features?: string[];
  symptoms?: string[];
  intake_summary?: string;
}
