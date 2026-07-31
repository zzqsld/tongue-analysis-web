import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Filter, ChevronLeft, ChevronRight, X, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AppLayout } from '@/components/layouts/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { queryVisitRecords, getVisitConstitutions } from '@/services/visitRecords';
import type { VisitRecord, HistoryFilters } from '@/types/bailaishi';

const PAGE_SIZE = 10;

export default function History() {
  const navigate = useNavigate();
  const { user, isLoggedIn, loading: authLoading } = useAuth();
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [constitutions, setConstitutions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<HistoryFilters>({
    keyword: '',
    startDate: '',
    endDate: '',
    constitution: '',
  });

  const fetchRecords = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    try {
      const data = await queryVisitRecords(user.id, !isLoggedIn, filters);
      setRecords(data);
      setPage(1);
    } finally {
      setLoading(false);
    }
  }, [user, isLoggedIn, authLoading, filters]);

  const fetchConstitutions = useCallback(async () => {
    if (authLoading) return;
    const list = await getVisitConstitutions(user.id, !isLoggedIn);
    setConstitutions(list);
  }, [user, isLoggedIn, authLoading]);

  useEffect(() => {
    void fetchRecords();
    void fetchConstitutions();
  }, [fetchRecords, fetchConstitutions]);

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const pagedRecords = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasActiveFilters =
    filters.keyword || filters.startDate || filters.endDate || filters.constitution;

  const clearFilters = () => {
    setFilters({ keyword: '', startDate: '', endDate: '', constitution: '' });
  };

  return (
    <AppLayout title="历史记录">
      <div className="space-y-5">
        {/* 筛选区 */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索体质或舌象特征"
                  value={filters.keyword}
                  onChange={e => setFilters((prev: HistoryFilters) => ({ ...prev, keyword: e.target.value }))}
                  className="pl-9"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 md:flex md:w-auto">
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    placeholder="开始日期"
                    value={filters.startDate}
                    onChange={e => setFilters((prev: HistoryFilters) => ({ ...prev, startDate: e.target.value }))}
                    className="pl-9"
                  />
                </div>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    placeholder="结束日期"
                    value={filters.endDate}
                    onChange={e => setFilters((prev: HistoryFilters) => ({ ...prev, endDate: e.target.value }))}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={filters.constitution}
                  onValueChange={value =>
                    setFilters((prev: HistoryFilters) => ({ ...prev, constitution: value === 'all' ? '' : value }))
                  }
                >
                  <SelectTrigger className="md:w-40">
                    <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="主体质" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部体质</SelectItem>
                    {constitutions.map(c => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="mr-1 h-4 w-4" />
                  清除
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 匿名用户提示条 */}
        {!isLoggedIn && (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="flex flex-col items-start gap-3 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-foreground">
                当前为匿名模式，记录仅保存在本设备。登录后可同步到云端并在多设备查看。
              </p>
              <Button size="sm" variant="outline" onClick={() => navigate('/login')}>
                <LogIn className="mr-2 h-4 w-4" />
                登录同步
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 记录列表 */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {hasActiveFilters ? (
                <>
                  <p>未找到符合条件的记录</p>
                  <Button variant="link" onClick={clearFilters}>
                    清除筛选条件
                  </Button>
                </>
              ) : (
                <>
                  <p>暂无问诊记录</p>
                  <p className="text-xs mt-1">完成一次完整问诊流程后，记录将显示在这里</p>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="space-y-3">
              {pagedRecords.map(record => (
                <Card
                  key={record.id}
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                  onClick={() => navigate(`/history/${record.id}`)}
                >
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{record.final_constitution || '未知体质'}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(record.created_at).toLocaleString('zh-CN')}
                      </p>
                      {record.questionnaire_summary && (
                        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                          {record.questionnaire_summary}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* 分页 */}
            {records.length > PAGE_SIZE && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-sm text-muted-foreground">
                  共 {records.length} 条，第 {page}/{totalPages} 页
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
