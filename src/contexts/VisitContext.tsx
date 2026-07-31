import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import type {
  IntakeData,
  TongueResult,
  ConsultationMessage,
  KnowledgeResult,
  AIModel,
} from '@/types/bailaishi';

interface VisitState {
  intake: IntakeData | null;
  questionnaireSummary: string;
  tongueImage: string | null;
  tongueResult: TongueResult | null;
  knowledgeResult: KnowledgeResult | null;
  aiModel: AIModel;
  consultationMessages: ConsultationMessage[];
  aiSummary: string;
  finalConstitution: string;
  finalAdvice: string;
}

interface VisitContextValue extends VisitState {
  setIntake: (data: IntakeData, summary: string) => void;
  setTongue: (image: string, result: TongueResult) => void;
  setKnowledgeResult: (result: KnowledgeResult) => void;
  setAIModel: (model: AIModel) => void;
  addMessage: (message: ConsultationMessage) => void;
  setConsultSummary: (summary: string) => void;
  setFinalResult: (constitution: string, advice: string) => void;
  resetVisit: () => void;
  /** 仅重置问诊对话（保留问卷与舌诊结果），每次进入问诊页前调用 */
  resetConsult: () => void;
}

const initialState: VisitState = {
  intake: null,
  questionnaireSummary: '',
  tongueImage: null,
  tongueResult: null,
  knowledgeResult: null,
  aiModel: 'deepseek',
  consultationMessages: [],
  aiSummary: '',
  finalConstitution: '',
  finalAdvice: '',
};

const VisitContext = createContext<VisitContextValue | null>(null);

export function VisitProvider({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useAuth();
  const storageKey = isLoggedIn ? 'bailaishi_visit_user' : 'bailaishi_visit_anon';
  // 匿名草稿也用 localStorage，避免误关标签页丢失问诊进度
  const storage = localStorage;

  const [state, setState] = useState<VisitState>(() => {
    try {
      const raw = storage.getItem(storageKey);
      if (raw) return { ...initialState, ...JSON.parse(raw) };
    } catch {
      // 忽略解析错误
    }
    return initialState;
  });

  // 当登录状态切换时，重新加载对应存储的数据
  useEffect(() => {
    try {
      const raw = storage.getItem(storageKey);
      if (raw) {
        setState(prev => ({ ...initialState, ...JSON.parse(raw) }));
      } else {
        setState(initialState);
      }
    } catch {
      setState(initialState);
    }
  }, [isLoggedIn, storageKey]);

  // 状态变化时持久化
  useEffect(() => {
    storage.setItem(storageKey, JSON.stringify(state));
  }, [state, storageKey, storage]);

  const setIntake = (data: IntakeData, summary: string) =>
    setState(prev => ({ ...prev, intake: data, questionnaireSummary: summary }));

  const setTongue = (image: string, result: TongueResult) =>
    setState(prev => ({ ...prev, tongueImage: image, tongueResult: result }));

  const setKnowledgeResult = (result: KnowledgeResult) =>
    setState(prev => ({ ...prev, knowledgeResult: result }));

  const setAIModel = (model: AIModel) => setState(prev => ({ ...prev, aiModel: model }));

  const addMessage = (message: ConsultationMessage) =>
    setState(prev => ({ ...prev, consultationMessages: [...prev.consultationMessages, message] }));

  const setConsultSummary = (summary: string) =>
    setState(prev => ({ ...prev, aiSummary: summary }));

  const setFinalResult = (constitution: string, advice: string) =>
    setState(prev => ({ ...prev, finalConstitution: constitution, finalAdvice: advice }));

  const resetVisit = () => setState(initialState);

  const resetConsult = () =>
    setState(prev => ({
      ...prev,
      knowledgeResult: null,
      consultationMessages: [],
      aiSummary: '',
      finalConstitution: '',
      finalAdvice: '',
    }));

  return (
    <VisitContext.Provider
      value={{
        ...state,
        setIntake,
        setTongue,
        setKnowledgeResult,
        setAIModel,
        addMessage,
        setConsultSummary,
        setFinalResult,
        resetVisit,
        resetConsult,
      }}
    >
      {children}
    </VisitContext.Provider>
  );
}

export function useVisit() {
  const ctx = useContext(VisitContext);
  if (!ctx) {
    throw new Error('useVisit 必须在 VisitProvider 内使用');
  }
  return ctx;
}
