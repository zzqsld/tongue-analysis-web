-- ============================================================
-- SECTION: SCHEMA
-- ============================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS "public";


--
-- Name: SCHEMA "public"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA "public" IS 'standard public schema';


--
-- Name: pg_graphql; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";


--
-- Name: EXTENSION "pg_graphql"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "pg_graphql" IS 'pg_graphql: GraphQL support';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";


--
-- Name: EXTENSION "pgcrypto"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "pgcrypto" IS 'cryptographic functions';


--
-- Name: supabase_vault; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";


--
-- Name: EXTENSION "supabase_vault"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "supabase_vault" IS 'Supabase Vault Extension';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


SET default_tablespace = '';

SET default_table_access_method = "heap";

--
-- Name: classics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."classics" (
    "id" integer NOT NULL,
    "book" "text" NOT NULL,
    "chapter" "text",
    "paragraph" "text",
    "content" "text" NOT NULL,
    "keywords" "text",
    "source" "text"
);


--
-- Name: constitution_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."constitution_rules" (
    "id" integer NOT NULL,
    "constitution" "text" NOT NULL,
    "tongue_features" "jsonb",
    "face_color" "text",
    "symptoms" "jsonb",
    "food_therapy_ids" "jsonb",
    "lifestyle_advice" "text",
    "herbs_advice" "text",
    "rule_name" "text" NOT NULL,
    "secondary_symptoms" "jsonb",
    "follow_up_questions" "jsonb",
    "herb_recommendations" "jsonb",
    "confidence_weight" real DEFAULT 1.0
);


--
-- Name: food_therapy; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."food_therapy" (
    "id" integer NOT NULL,
    "constitution" "text" NOT NULL,
    "category" "text",
    "name" "text" NOT NULL,
    "ingredients" "text",
    "method" "text",
    "effect" "text",
    "contraindication" "text",
    "source" "text",
    "daily_advice" "text"
);


--
-- Name: formulas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."formulas" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "ingredients" "text",
    "ingredient_details" "jsonb",
    "effect" "text",
    "indications" "text",
    "usage" "text",
    "source" "text",
    "related_constitution" "text"
);


--
-- Name: herb_symptom_map; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."herb_symptom_map" (
    "id" integer NOT NULL,
    "herb_name" "text",
    "symptom" "text",
    "relation_type" "text",
    "confidence" real
);


--
-- Name: herbs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."herbs" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "alias" "text",
    "category" "text",
    "nature" "text",
    "taste" "text",
    "meridian" "text",
    "functions" "text",
    "indications" "text",
    "dosage" "text",
    "contraindication" "text",
    "source" "text"
);


--
-- Name: visit_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS "public"."visit_records" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "intake_data" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "questionnaire_summary" "text",
    "tongue_image" "text",
    "tongue_result" "jsonb",
    "knowledge_result" "jsonb",
    "consultation_messages" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "ai_summary" "text",
    "final_constitution" "text",
    "final_advice" "text"
);


--
-- Name: classics classics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'classics_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'classics'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."classics"
    ADD CONSTRAINT "classics_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: constitution_rules constitution_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'constitution_rules_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'constitution_rules'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."constitution_rules"
    ADD CONSTRAINT "constitution_rules_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: food_therapy food_therapy_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'food_therapy_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'food_therapy'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."food_therapy"
    ADD CONSTRAINT "food_therapy_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: formulas formulas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'formulas_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'formulas'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."formulas"
    ADD CONSTRAINT "formulas_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: herb_symptom_map herb_symptom_map_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'herb_symptom_map_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'herb_symptom_map'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."herb_symptom_map"
    ADD CONSTRAINT "herb_symptom_map_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: herbs herbs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'herbs_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'herbs'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."herbs"
    ADD CONSTRAINT "herbs_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records visit_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE con.conname = 'visit_records_pkey'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
ALTER TABLE ONLY "public"."visit_records"
    ADD CONSTRAINT "visit_records_pkey" PRIMARY KEY ("id");
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: classics; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."classics" ENABLE ROW LEVEL SECURITY;

--
-- Name: constitution_rules; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."constitution_rules" ENABLE ROW LEVEL SECURITY;

--
-- Name: food_therapy; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."food_therapy" ENABLE ROW LEVEL SECURITY;

--
-- Name: formulas; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."formulas" ENABLE ROW LEVEL SECURITY;

--
-- Name: herb_symptom_map; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."herb_symptom_map" ENABLE ROW LEVEL SECURITY;

--
-- Name: herbs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."herbs" ENABLE ROW LEVEL SECURITY;

--
-- Name: classics knowledge_classics_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_classics_select'
      AND n.nspname = 'public'
      AND c.relname = 'classics'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_classics_select" ON "public"."classics" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: constitution_rules knowledge_constitution_rules_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_constitution_rules_select'
      AND n.nspname = 'public'
      AND c.relname = 'constitution_rules'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_constitution_rules_select" ON "public"."constitution_rules" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: food_therapy knowledge_food_therapy_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_food_therapy_select'
      AND n.nspname = 'public'
      AND c.relname = 'food_therapy'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_food_therapy_select" ON "public"."food_therapy" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: formulas knowledge_formulas_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_formulas_select'
      AND n.nspname = 'public'
      AND c.relname = 'formulas'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_formulas_select" ON "public"."formulas" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: herb_symptom_map knowledge_herb_symptom_map_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_herb_symptom_map_select'
      AND n.nspname = 'public'
      AND c.relname = 'herb_symptom_map'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_herb_symptom_map_select" ON "public"."herb_symptom_map" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: herbs knowledge_herbs_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'knowledge_herbs_select'
      AND n.nspname = 'public'
      AND c.relname = 'herbs'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "knowledge_herbs_select" ON "public"."herbs" FOR SELECT USING (true);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE "public"."visit_records" ENABLE ROW LEVEL SECURITY;

--
-- Name: visit_records visit_records_anon_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'visit_records_anon_select'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "visit_records_anon_select" ON "public"."visit_records" FOR SELECT TO "anon" USING (false);
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records visit_records_owner_delete; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'visit_records_owner_delete'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "visit_records_owner_delete" ON "public"."visit_records" FOR DELETE USING (("user_id" = ("auth"."uid"())::"text"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records visit_records_owner_insert; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'visit_records_owner_insert'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "visit_records_owner_insert" ON "public"."visit_records" FOR INSERT WITH CHECK (("user_id" = ("auth"."uid"())::"text"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records visit_records_owner_select; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'visit_records_owner_select'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "visit_records_owner_select" ON "public"."visit_records" FOR SELECT USING (("user_id" = ("auth"."uid"())::"text"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- Name: visit_records visit_records_owner_update; Type: POLICY; Schema: public; Owner: -
--

DO $pg_schema_restore$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy pol
    JOIN pg_class c ON c.oid = pol.polrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE pol.polname = 'visit_records_owner_update'
      AND n.nspname = 'public'
      AND c.relname = 'visit_records'
  ) THEN
    EXECUTE $pg_schema_sql$
CREATE POLICY "visit_records_owner_update" ON "public"."visit_records" FOR UPDATE USING (("user_id" = ("auth"."uid"())::"text"));
$pg_schema_sql$;
  END IF;
END
$pg_schema_restore$;


--
-- PostgreSQL database dump complete
--




-- ============================================================
-- SECTION: DIFF FILTER OBJECTS
-- ============================================================
-- Objects that match diff-filter.json but cannot be represented
-- precisely by pg_dump --filter.


-- ============================================================
-- SECTION: STORAGE BUCKETS DATA
-- ============================================================


-- ============================================================
-- SECTION: CRON JOBS
-- ============================================================
-- 用户自定义 pg_cron 任务。

