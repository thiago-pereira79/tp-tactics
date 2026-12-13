import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/src/app/AppContext';
import { PWAFeedbackLayer } from '@/src/components/feedback/PWAStatusBar';
import { GamePage } from '@/src/features/game/GamePage';

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<GamePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PWAFeedbackLayer />
      </HashRouter>
    </AppProvider>
  );
}
