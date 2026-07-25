import { supabase } from '@/db/supabase';
import type { AuthUser } from '@/types/tongue';

/**
 * 将用户名映射为 Supabase Auth 可识别的邮箱地址
 * 由于 UI 使用用户名/密码，内部以固定域名占位
 */
function usernameToEmail(username: string): string {
  return `${username.replace(/[^a-zA-Z0-9_\-]/g, '_')}@bailaishi.local`;
}

function mapUser(sessionUser: { id: string; email?: string | null }, username: string): AuthUser {
  return {
    id: sessionUser.id,
    username,
    isAnonymous: false,
  };
}

/**
 * 获取当前登录用户（从 Supabase 会话）
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return null;
  const user = data.session.user;
  const username = (user.user_metadata?.username as string) ?? user.email?.split('@')[0] ?? '用户';
  return mapUser(user, username);
}

/**
 * 使用用户名/密码登录
 */
export async function login(username: string, password: string): Promise<AuthUser> {
  const email = usernameToEmail(username);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(error.message || '用户名或密码错误');
  }
  if (!data.user) {
    throw new Error('登录失败，请稍后重试');
  }
  return mapUser(data.user, username);
}

/**
 * 使用用户名/密码注册
 */
export async function register(username: string, password: string): Promise<AuthUser> {
  const email = usernameToEmail(username);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
    },
  });
  if (error) {
    throw new Error(error.message || '注册失败');
  }
  if (!data.user) {
    throw new Error('注册失败，请稍后重试');
  }
  return mapUser(data.user, username);
}

/**
 * 退出登录
 */
export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || '退出失败');
  }
}
