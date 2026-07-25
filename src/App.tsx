import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { VisitProvider } from '@/contexts/VisitContext';
import { RouteGuard } from '@/components/common/RouteGuard';

import { routes } from './routes';

function App() {
  return (
    <Router>
      <AuthProvider>
        <VisitProvider>
          <RouteGuard>
            <IntersectObserver />
            <div className="flex min-h-screen w-full">
              <main className="flex-1 min-w-0">
                <Routes>
                  {routes.map((route, index) => (
                    <Route
                      key={index}
                      path={route.path}
                      element={route.element}
                    />
                  ))}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
            <Toaster />
          </RouteGuard>
        </VisitProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
