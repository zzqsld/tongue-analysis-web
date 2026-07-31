import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import * as authApi from '@/services/auth';
import { getAnonymousSessionId } from '@/lib/fingerprint';
import { migrateAnonymousRecordsToCloud } from '@/services/visitRecords';
import type { AuthUser } from '@/types/tongue';

interface AuthContextType {
  user: AuthUser;
  loading: boolean;
  isLoggedIn: boolean;
  signInWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

/**
 * 创建匿名访客用户（基于浏览器指纹 + 会话 ID）
 */
function createAnonymousUser(): AuthUser {
  return {
    id: getAnonymousSessionId(),
    username: '访客用户',
    isAnonymous: true,
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser>(createAnonymousUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const stored = await authApi.getCurrentUser();
        if (mounted) setUser(stored ?? createAnonymousUser());
      } catch {
        if (mounted) setUser(createAnonymousUser());
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void init();

    // 监听 Supabase 认证状态变化
    const { data: subscription } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const username =
          (session.user.user_metadata?.username as string) ?? session.user.email?.split('@')[0] ?? '用户';
        setUser({ id: session.user.id, username, isAnonymous: false });
      }
      if (event === 'SIGNED_OUT') {
        setUser(createAnonymousUser());
      }
    });

    return () => {
      mounted = false;
      subscription?.subscription.unsubscribe();
    };
  }, []);

  /** 登录/注册成功后，把本设备匿名记录迁移到云端账号 */
  const migrateLocalRecords = async (cloudUserId: string) => {
    const deviceId = getAnonymousSessionId();
    try {
      const count = await migrateAnonymousRecordsToCloud(cloudUserId, deviceId);
      if (count > 0) {
        toast.success(`已将本设备 ${count} 条匿名记录同步到云端`);
      }
    } catch {
      // 迁移失败不打断登录流程
    }
  };

  const signInWithUsername = async (username: string, password: string) => {
    try {
      const currentUser = await authApi.login(username, password);
      setUser(currentUser);
      void migrateLocalRecords(currentUser.id);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUpWithUsername = async (username: string, password: string) => {
    try {
      const currentUser = await authApi.register(username, password);
      setUser(currentUser);
      void migrateLocalRecords(currentUser.id);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      await authApi.logout();
      setUser(createAnonymousUser());
      toast.success('已退出登录');
    } catch (error) {
      toast.error((error as Error).message || '退出失败');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLoggedIn: !user.isAnonymous,
        signInWithUsername,
        signUpWithUsername,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
