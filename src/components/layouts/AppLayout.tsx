import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, ScanLine, History, User, Menu, LogOut, Leaf, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const navItems = [
  { name: '首页', path: '/', icon: Home },
  { name: '历史记录', path: '/history', icon: History },
  { name: '个人中心', path: '/profile', icon: User },
];

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const { user, isLoggedIn, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const renderNav = (onClick?: () => void) => (
    <nav className="flex flex-col gap-1">
      {navItems.map(item => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onClick}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen w-full">
      {/* 桌面侧边栏 */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-border bg-sidebar">
        <div className="flex h-16 items-center gap-2 px-6 border-b border-border">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="font-heading text-lg font-semibold">中医舌诊</span>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {renderNav()}
        </div>

        <div className="border-t border-border p-4">
          {isLoggedIn ? (
            <>
              <div className="flex items-center gap-3 rounded-lg bg-muted px-3 py-3 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{user.username}</p>
                  <p className="text-xs text-muted-foreground truncate">已登录</p>
                </div>
              </div>
              <Button variant="outline" className="w-full justify-start gap-2" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                退出登录
              </Button>
            </>
          ) : (
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/login')}>
              <LogIn className="h-4 w-4" />
              登录 / 注册
            </Button>
          )}
        </div>
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 移动端顶部导航 */}
        <header className="lg:hidden flex h-14 items-center justify-between border-b border-border bg-background px-4">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">打开菜单</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-sidebar">
                <div className="flex h-14 items-center gap-2 px-4 border-b border-border">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Leaf className="h-4 w-4" />
                  </div>
                  <span className="font-heading text-base font-semibold">中医舌诊</span>
                </div>
                <div className="flex flex-col h-[calc(100vh-3.5rem)]">
                  <div className="flex-1 overflow-y-auto px-3 py-4">
                    {renderNav(() => setMobileOpen(false))}
                  </div>
                  <div className="border-t border-border p-3">
                    {isLoggedIn ? (
                      <Button
                        variant="outline"
                        className="w-full justify-start gap-2"
                        onClick={() => {
                          setMobileOpen(false);
                          void handleLogout();
                        }}
                      >
                        <LogOut className="h-4 w-4" />
                        退出登录
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full justify-start gap-2"
                        onClick={() => {
                          setMobileOpen(false);
                          navigate('/login');
                        }}
                      >
                        <LogIn className="h-4 w-4" />
                        登录 / 注册
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
            <span className="font-heading text-base font-semibold truncate">{title ?? '中医舌诊'}</span>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
            <Leaf className="h-4 w-4" />
          </div>
        </header>

        {/* 页面标题栏（桌面端） */}
        {title && (
          <div className="hidden lg:flex h-16 items-center border-b border-border bg-background px-8">
            <h1 className="font-heading text-xl font-semibold">{title}</h1>
          </div>
        )}

        <main className="flex-1 min-w-0 overflow-x-hidden">
          <div className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
