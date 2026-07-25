import type { ReactNode } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Intake from './pages/Intake';
import Tongue from './pages/Tongue';
import Consult from './pages/Consult';
import Report from './pages/Report';
import History from './pages/History';
import ResultDetail from './pages/ResultDetail';
import Profile from './pages/Profile';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. Has no effect when RouteGuard is not in use. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  {
    name: '登录',
    path: '/login',
    element: <Login />,
    public: true,
  },
  {
    name: '注册',
    path: '/register',
    element: <Register />,
    public: true,
  },
  {
    name: '首页',
    path: '/',
    element: <Home />,
    public: true,
  },
  {
    name: '基础问卷',
    path: '/intake',
    element: <Intake />,
    public: true,
  },
  {
    name: '舌诊采集',
    path: '/tongue',
    element: <Tongue />,
    public: true,
  },
  {
    name: 'AI 问诊',
    path: '/consult',
    element: <Consult />,
    public: true,
  },
  {
    name: '问诊报告',
    path: '/report',
    element: <Report />,
    public: true,
  },
  {
    name: '历史记录',
    path: '/history',
    element: <History />,
    public: true,
  },
  {
    name: '报告详情',
    path: '/history/:id',
    element: <ResultDetail />,
    public: true,
  },
  {
    name: '个人中心',
    path: '/profile',
    element: <Profile />,
    public: true,
  },
];
