-- 中医知识库表
CREATE TABLE IF NOT EXISTS herbs (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  alias TEXT,
  category TEXT,
  nature TEXT,
  taste TEXT,
  meridian TEXT,
  functions TEXT,
  indications TEXT,
  dosage TEXT,
  contraindication TEXT,
  source TEXT
);

CREATE TABLE IF NOT EXISTS formulas (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ingredients TEXT,
  ingredient_details JSONB,
  effect TEXT,
  indications TEXT,
  usage TEXT,
  source TEXT,
  related_constitution TEXT
);

CREATE TABLE IF NOT EXISTS food_therapy (
  id INTEGER PRIMARY KEY,
  constitution TEXT NOT NULL,
  category TEXT,
  name TEXT NOT NULL,
  ingredients TEXT,
  method TEXT,
  effect TEXT,
  contraindication TEXT,
  source TEXT,
  daily_advice TEXT
);

CREATE TABLE IF NOT EXISTS classics (
  id INTEGER PRIMARY KEY,
  book TEXT NOT NULL,
  chapter TEXT,
  paragraph TEXT,
  content TEXT NOT NULL,
  keywords TEXT,
  source TEXT
);

CREATE TABLE IF NOT EXISTS constitution_rules (
  id INTEGER PRIMARY KEY,
  constitution TEXT NOT NULL,
  tongue_features JSONB,
  face_color TEXT,
  symptoms JSONB,
  food_therapy_ids JSONB,
  lifestyle_advice TEXT,
  herbs_advice TEXT,
  rule_name TEXT NOT NULL,
  secondary_symptoms JSONB,
  follow_up_questions JSONB,
  herb_recommendations JSONB,
  confidence_weight REAL DEFAULT 1.0
);

CREATE TABLE IF NOT EXISTS herb_symptom_map (
  id INTEGER PRIMARY KEY,
  herb_name TEXT,
  symptom TEXT,
  relation_type TEXT,
  confidence REAL
);

-- 问诊记录表
CREATE TABLE IF NOT EXISTS visit_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  intake_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  questionnaire_summary TEXT,
  tongue_image TEXT,
  tongue_result JSONB,
  knowledge_result JSONB,
  consultation_messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_summary TEXT,
  final_constitution TEXT,
  final_advice TEXT
);

-- 启用 RLS
ALTER TABLE visit_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE herbs ENABLE ROW LEVEL SECURITY;
ALTER TABLE formulas ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_therapy ENABLE ROW LEVEL SECURITY;
ALTER TABLE classics ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitution_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE herb_symptom_map ENABLE ROW LEVEL SECURITY;

-- 知识库公开只读
CREATE POLICY knowledge_herbs_select ON herbs FOR SELECT USING (true);
CREATE POLICY knowledge_formulas_select ON formulas FOR SELECT USING (true);
CREATE POLICY knowledge_food_therapy_select ON food_therapy FOR SELECT USING (true);
CREATE POLICY knowledge_classics_select ON classics FOR SELECT USING (true);
CREATE POLICY knowledge_constitution_rules_select ON constitution_rules FOR SELECT USING (true);
CREATE POLICY knowledge_herb_symptom_map_select ON herb_symptom_map FOR SELECT USING (true);

-- 问诊记录：认证用户只能读写自己的记录
CREATE POLICY visit_records_owner_select ON visit_records FOR SELECT USING (user_id = auth.uid()::text);
CREATE POLICY visit_records_owner_insert ON visit_records FOR INSERT WITH CHECK (user_id = auth.uid()::text);
CREATE POLICY visit_records_owner_update ON visit_records FOR UPDATE USING (user_id = auth.uid()::text);
CREATE POLICY visit_records_owner_delete ON visit_records FOR DELETE USING (user_id = auth.uid()::text);

-- 匿名用户：允许只读查看（通过 Edge Function 使用 service_role 写入）
CREATE POLICY visit_records_anon_select ON visit_records FOR SELECT TO anon USING (false);
