import { useNavigate } from 'react-router-dom';
import { User, LogOut, Shield, FileText, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function Profile() {
  const navigate = useNavigate();
  const { user, isLoggedIn, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    toast.success('已退出登录');
    navigate('/');
  };

  return (
    <AppLayout title="个人中心">
      <div className="max-w-2xl space-y-5">
        {/* 用户信息 */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <User className="h-8 w-8" />
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-xl font-semibold">{user.username}</h2>
                <p className="text-sm text-muted-foreground">
                  {isLoggedIn ? `账号 ID: ${user.id}` : '当前为匿名访客模式'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 登录提示 */}
        {!isLoggedIn && (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <p className="font-medium text-foreground">登录以保存问诊记录</p>
                <p className="text-muted-foreground">匿名模式下的数据关闭网页后将丢失</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                <LogIn className="mr-2 h-4 w-4" />
                立即登录
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 说明 */}
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              关于本系统
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              白医生中医 AI 助手整合基础问卷、舌象图像识别、中医知识库 RAG 与多轮 AI 问诊，为体质辨识与健康调理提供参考。
            </p>
            <p>
              当前登录信息保留在本地浏览器中，登录用户的问诊记录会同步至服务端。匿名用户的数据仅在当前会话有效。
            </p>
          </CardContent>
        </Card>

        {/* 免责声明 */}
        <Card className="border-accent/30 bg-accent/5">
          <CardContent className="flex items-start gap-3 p-4">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="text-sm">
              <p className="font-medium text-foreground">免责声明</p>
              <p className="mt-1 text-muted-foreground">
                分析结果仅供参考，不能替代专业医疗诊断。如有健康疑虑，请咨询正规医疗机构。
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 退出登录 */}
        {isLoggedIn ? (
          <Button variant="outline" className="w-full justify-center gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            退出登录
          </Button>
        ) : (
          <Button className="w-full justify-center gap-2" onClick={() => navigate('/login')}>
            <LogIn className="h-4 w-4" />
            登录 / 注册
          </Button>
        )}
      </div>
    </AppLayout>
  );
}
