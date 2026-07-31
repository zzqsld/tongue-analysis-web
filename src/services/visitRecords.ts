import { supabase } from '@/db/supabase';
import type { VisitRecord, HistoryFilters } from '@/types/bailaishi';

/** 校验是否为合法 UUID，防止非法值发送到 Postgres */
function isValidUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

const ANON_STORAGE_KEY = 'bailaishi_anon_records';

function readLocalRecords(): VisitRecord[] {
  try {
    return JSON.parse(localStorage.getItem(ANON_STORAGE_KEY) ?? '[]') as VisitRecord[];
  } catch {
    return [];
  }
}

function writeLocalRecords(records: VisitRecord[]): void {
  try {
    localStorage.setItem(ANON_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // localStorage 写满时静默失败，避免影响主流程
  }
}

/**
 * 创建问诊记录
 * 登录用户写入 Supabase（云端持久化），匿名用户写入 localStorage（本设备持久化）
 */
export async function createVisitRecord(
  userId: string,
  isAnonymous: boolean,
  record: Omit<VisitRecord, 'id' | 'user_id' | 'created_at'>
): Promise<VisitRecord> {
  if (isAnonymous) {
    // 匿名用户保存到本设备 localStorage，登录后可迁移到云端
    const anonRecord: VisitRecord = {
      id: `anon_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      user_id: userId,
      created_at: new Date().toISOString(),
      ...record,
    };
    const existing = readLocalRecords();
    existing.unshift(anonRecord);
    writeLocalRecords(existing);
    return anonRecord;
  }

  const { data, error } = await supabase
    .from('visit_records')
    .insert({
      user_id: userId,
      intake_data: record.intake_data,
      questionnaire_summary: record.questionnaire_summary,
      tongue_image: record.tongue_image,
      tongue_result: record.tongue_result,
      knowledge_result: record.knowledge_result,
      consultation_messages: record.consultation_messages,
      ai_summary: record.ai_summary,
      final_constitution: record.final_constitution,
      final_advice: record.final_advice,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || '保存记录失败');
  }

  return data as VisitRecord;
}

/**
 * 登录后把本设备的匿名记录迁移到云端账号。
 * 返回迁移成功的条数。
 */
export async function migrateAnonymousRecordsToCloud(cloudUserId: string, deviceId: string): Promise<number> {
  const local = readLocalRecords().filter(r => r.user_id === deviceId);
  if (local.length === 0) return 0;

  let migrated = 0;
  const failedIds = new Set<string>();
  for (const record of local) {
    try {
      await createVisitRecord(cloudUserId, false, {
        intake_data: record.intake_data,
        questionnaire_summary: record.questionnaire_summary,
        tongue_image: record.tongue_image,
        tongue_result: record.tongue_result,
        knowledge_result: record.knowledge_result,
        consultation_messages: record.consultation_messages,
        ai_summary: record.ai_summary,
        final_constitution: record.final_constitution,
        final_advice: record.final_advice,
      });
      migrated += 1;
    } catch {
      failedIds.add(record.id);
    }
  }

  // 只保留其他设备的记录 + 本设备迁移失败的记录，已成功迁移的从本地清除
  const remaining = readLocalRecords().filter(
    r => r.user_id !== deviceId || failedIds.has(r.id)
  );
  writeLocalRecords(remaining);
  return migrated;
}

/**
 * 查询当前用户的问诊记录
 */
export async function queryVisitRecords(
  userId: string,
  isAnonymous: boolean,
  filters: HistoryFilters
): Promise<VisitRecord[]> {
  if (isAnonymous) {
    let records = readLocalRecords();
    records = records.filter(r => r.user_id === userId);

    if (filters.keyword?.trim()) {
      const kw = filters.keyword.trim().toLowerCase();
      records = records.filter(
        r =>
          (r.final_constitution?.toLowerCase() ?? '').includes(kw) ||
          (r.questionnaire_summary?.toLowerCase() ?? '').includes(kw) ||
          (r.ai_summary?.toLowerCase() ?? '').includes(kw)
      );
    }

    if (filters.startDate) {
      const start = new Date(filters.startDate).getTime();
      records = records.filter(r => new Date(r.created_at).getTime() >= start);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate).setHours(23, 59, 59, 999);
      records = records.filter(r => new Date(r.created_at).getTime() <= end);
    }
    if (filters.constitution) {
      records = records.filter(r => r.final_constitution === filters.constitution);
    }

    records.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return records;
  }

  let query = supabase
    .from('visit_records')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  // userId 必须是合法 UUID，否则直接返回空
  if (!userId || !isValidUUID(userId)) return [];

  if (filters.startDate) {
    query = query.gte('created_at', `${filters.startDate}T00:00:00Z`);
  }
  if (filters.endDate) {
    query = query.lte('created_at', `${filters.endDate}T23:59:59Z`);
  }
  if (filters.constitution) {
    query = query.eq('final_constitution', filters.constitution);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || '查询记录失败');
  }

  let records = (data ?? []) as VisitRecord[];
  if (filters.keyword?.trim()) {
    const kw = filters.keyword.trim().toLowerCase();
    records = records.filter(
      r =>
        (r.final_constitution?.toLowerCase() ?? '').includes(kw) ||
        (r.questionnaire_summary?.toLowerCase() ?? '').includes(kw) ||
        (r.ai_summary?.toLowerCase() ?? '').includes(kw)
    );
  }

  return records;
}

/**
 * 根据 ID 获取单条记录
 */
export async function getVisitRecordById(
  userId: string,
  isAnonymous: boolean,
  id: string
): Promise<VisitRecord | null> {
  if (isAnonymous) {
    const records = readLocalRecords();
    return records.find(r => r.id === id && r.user_id === userId) ?? null;
  }

  if (!userId || !isValidUUID(userId)) return null;

  const { data, error } = await supabase
    .from('visit_records')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message || '加载记录失败');
  }

  return data as VisitRecord;
}

/**
 * 获取当前用户所有可用体质（用于筛选下拉）
 */
export async function getVisitConstitutions(
  userId: string,
  isAnonymous: boolean
): Promise<string[]> {
  const records = await queryVisitRecords(userId, isAnonymous, {
    keyword: '',
    startDate: '',
    endDate: '',
    constitution: '',
  });
  return Array.from(new Set(records.map(r => r.final_constitution).filter((c): c is string => Boolean(c))));
}
