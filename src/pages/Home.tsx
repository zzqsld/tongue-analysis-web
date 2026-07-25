import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, History, ChevronRight, Leaf, LogIn, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { queryVisitRecords } from '@/services/visitRecords';
import type { VisitRecord } from '@/types/bailaishi';

export default function Home() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const [recentRecords, setRecentRecords] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    queryVisitRecords(user.id, !isLoggedIn, { keyword: '', startDate: '', endDate: '', constitution: '' })
      .then(all => setRecentRecords(all.slice(0, 3)))
      .catch(() => setRecentRecords([]))
      .finally(() => setLoading(false));
  }, [user, isLoggedIn]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* 欢迎与快速开始 */}
        <section className="rounded-2xl bg-primary p-6 text-primary-foreground md:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-foreground/20">
              <Leaf className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-xl md:text-2xl font-semibold">
                {isLoggedIn ? `欢迎回来，${user.username}` : '白医生中医 AI 助手'}
              </h1>
              <p className="mt-2 text-sm opacity-90 max-w-md">
                通过基础问卷、舌象识别与 AI 多轮问诊，为您提供中医体质辨识与健康调理建议。
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-primary-foreground/40 bg-primary-foreground text-primary hover:bg-primary-foreground/90 hover:text-primary"
                  onClick={() => navigate('/intake')}
                >
                  <ClipboardList className="mr-2 h-5 w-5" />
                  开始新问诊
                </Button>
                {!isLoggedIn && (
                  <Button
                    variant="ghost"
                    size="lg"
                    className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                    onClick={() => navigate('/login')}
                  >
                    <LogIn className="mr-2 h-5 w-5" />
                    登录以保存记录
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 功能入口 */}
        <section className="grid gap-4 md:grid-cols-2">
          <Card className="cursor-pointer transition-colors hover:bg-muted/50" onClick={() => navigate('/intake')}>
            <CardContent className="flex items-center justify-between p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">开始问诊</p>
                  <p className="text-xs text-muted-foreground">问卷 → 舌诊 → AI 问诊 → 报告</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </CardContent>
          </Card>

          <Card className="cursor-pointer transition-colors hover:bg-muted/50" onClick={() => navigate('/history')}>
            <CardContent className="flex items-center justify-between p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-medium">历史记录</p>
                  <p className="text-xs text-muted-foreground">查看过往问诊报告</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </CardContent>
          </Card>
        </section>

        {/* 最近记录 */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold">最近问诊</h2>
            {isLoggedIn && (
              <Button variant="ghost" size="sm" onClick={() => navigate('/history')}>
                查看全部
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>

          {!isLoggedIn ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <p>登录后可保存并查看历史问诊记录</p>
                <Button variant="link" onClick={() => navigate('/login')}>
                  立即登录
                </Button>
              </CardContent>
            </Card>
          ) : loading ? (
            <div className="space-y-3">
              {[1, 2].map(i => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : recentRecords.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                <p>暂无问诊记录</p>
                <p className="text-xs mt-1">完成一次问诊流程后，记录将显示在这里</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentRecords.map(record => (
                <Card
                  key={record.id}
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                  onClick={() => navigate(`/history/${record.id}`)}
                >
                  <CardContent className="flex items-center justify-between p-4">
                    <div>
                      <p className="font-medium">{record.final_constitution || '未知体质'}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(record.created_at).toLocaleString('zh-CN')}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
