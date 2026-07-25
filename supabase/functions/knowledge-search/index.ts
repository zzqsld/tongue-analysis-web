import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

interface SearchRequest {
  constitution?: string;
  tongue_features?: string[];
  symptoms?: string[];
  intake_summary?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function normalizeConstitution(name?: string): string {
  if (!name) return '';
  // 去掉"质"后缀以兼容不同写法
  return name.replace(/质$/, '');
}

async function searchConstitutionRules(
  supabase: ReturnType<typeof createClient>,
  constitution: string
) {
  const { data, error } = await supabase
    .from('constitution_rules')
    .select('*')
    .ilike('constitution', `%${normalizeConstitution(constitution)}%`)
    .order('confidence_weight', { ascending: false })
    .limit(3);

  if (error) throw error;
  return data ?? [];
}

async function searchFoodTherapy(
  supabase: ReturnType<typeof createClient>,
  constitution: string
) {
  const { data, error } = await supabase
    .from('food_therapy')
    .select('*')
    .ilike('constitution', `%${normalizeConstitution(constitution)}%`)
    .limit(5);

  if (error) throw error;
  return data ?? [];
}

async function searchFormulas(
  supabase: ReturnType<typeof createClient>,
  constitution: string
) {
  const { data, error } = await supabase
    .from('formulas')
    .select('*')
    .ilike('related_constitution', `%${normalizeConstitution(constitution)}%`)
    .limit(5);

  if (error) throw error;
  return data ?? [];
}

async function searchHerbsBySymptoms(
  supabase: ReturnType<typeof createClient>,
  symptoms: string[]
) {
  if (!symptoms.length) return [];
  const patterns = symptoms.map(s => `%${s}%`);
  // 使用 OR 条件：任一症状匹配
  const orConditions = patterns.map(() => 'symptom.ilike.any').join(',');
  // supabase-js 的 or 语法
  const filters = symptoms.map(s => `symptom.ilike.%${s}%`).join(',');
  const { data, error } = await supabase
    .from('herb_symptom_map')
    .select('herb_name, symptom, relation_type, confidence')
    .or(filters)
    .order('confidence', { ascending: false })
    .limit(10);

  if (error) throw error;
  return data ?? [];
}

async function searchHerbsByName(
  supabase: ReturnType<typeof createClient>,
  herbNames: string[]
) {
  if (!herbNames.length) return [];
  const filters = herbNames.map(n => `name.ilike.%${n}%`).join(',');
  const { data, error } = await supabase
    .from('herbs')
    .select('id, name, category, nature, taste, functions, indications')
    .or(filters)
    .limit(10);

  if (error) throw error;
  return data ?? [];
}

async function searchClassics(
  supabase: ReturnType<typeof createClient>,
  keywords: string[]
) {
  if (!keywords.length) return [];
  // 对内容进行模式匹配，取最相关的若干条
  const filters = keywords.map(k => `content.ilike.%${k}%`).join(',');
  const { data, error } = await supabase
    .from('classics')
    .select('id, book, chapter, content, source')
    .or(filters)
    .limit(5);

  if (error) throw error;
  return data ?? [];
}

serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, serviceKey);

    const body: SearchRequest = await req.json();
    const { constitution, tongue_features = [], symptoms = [], intake_summary = '' } = body;

    // 构建检索关键词
    const keywords: string[] = [];
    if (constitution) keywords.push(constitution);
    if (tongue_features?.length) keywords.push(...tongue_features);
    if (symptoms?.length) keywords.push(...symptoms);
    if (intake_summary) {
      // 从摘要中提取若干关键词（简单按常见中医术语过滤）
      const commonTerms = ['失眠', '便秘', '腹泻', '口干', '畏寒', '多汗', '疲劳', '焦虑', '抑郁'];
      commonTerms.forEach(term => {
        if (intake_summary.includes(term)) keywords.push(term);
      });
    }

    const [constitutionRules, foodTherapies, formulas, herbSymptoms, classics] = await Promise.all([
      constitution ? searchConstitutionRules(supabase, constitution) : Promise.resolve([]),
      constitution ? searchFoodTherapy(supabase, constitution) : Promise.resolve([]),
      constitution ? searchFormulas(supabase, constitution) : Promise.resolve([]),
      symptoms.length ? searchHerbsBySymptoms(supabase, symptoms) : Promise.resolve([]),
      keywords.length ? searchClassics(supabase, keywords) : Promise.resolve([]),
    ]);

    // 根据 herb_symptom_map 的结果再查 herbs 表详情
    const relatedHerbNames = Array.from(new Set(herbSymptoms.map(h => h.herb_name).filter(Boolean)));
    const herbs = await searchHerbsByName(supabase, relatedHerbNames);

    return new Response(
      JSON.stringify({
        constitution_rules: constitutionRules,
        food_therapy: foodTherapies,
        formulas,
        herb_symptom_map: herbSymptoms,
        herbs,
        classics,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
