import { useAuth } from '@/contexts/AuthContext';

interface RouteGuardProps {
  children: React.ReactNode;
}

/**
 * 路由守卫：当前版本所有页面均公开访问，不再强制跳转登录。
 * 匿名用户在具体页面内根据 isLoggedIn 状态展示对应功能和引导。
 */
export function RouteGuard({ children }: RouteGuardProps) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  return <>{children}</>;
}