import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ToastProvider } from '@/lib/toast';
import GuideMount from '@/components/GuideMount';
import FeedbackWidgetMount from '@/components/FeedbackWidgetMount';
import RouteRecorder from '@/components/RouteRecorder';
import StudyPage from '@/pages/StudyPage';
import AdminPage from '@/pages/AdminPage';
import AgentsPage from '@/pages/AgentsPage';
import SignIn from '@/features/auth/SignIn';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RouteRecorder />
          <GuideMount />
          <FeedbackWidgetMount />
          <Routes>
            <Route path="/" element={<StudyPage />} />
            <Route path="/lesson/:n" element={<StudyPage />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/agents" element={<AgentsPage />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
