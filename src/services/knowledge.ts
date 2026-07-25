import { supabase } from '@/db/supabase';
import type { KnowledgeResult, KnowledgeSearchParams } from '@/types/bailaishi';

/**
 * 调用知识库检索 Edge Function
 * 根据体质、舌象特征、症状检索药食同源、体质规则、经典条文等证据
 */
export async function searchKnowledge(params: KnowledgeSearchParams): Promise<KnowledgeResult> {
  const { data, error } = await supabase.functions.invoke('knowledge-search', {
    body: params,
  });

  if (error) {
    throw new Error(error.message || '知识库检索失败');
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return {
    constitution_rules: data?.constitution_rules ?? [],
    food_therapy: data?.food_therapy ?? [],
    formulas: data?.formulas ?? [],
    herb_symptom_map: data?.herb_symptom_map ?? [],
    herbs: data?.herbs ?? [],
    classics: data?.classics ?? [],
  };
}
