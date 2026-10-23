import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ToastProvider } from '@/lib/toast';
import GuideMount from '@/components/GuideMount';
import FeedbackWidgetMount from '@/components/FeedbackWidgetMount';
import RouteRecorder from '@/components/RouteRecorder';
import VoiceRuntime from '@/components/voice/VoiceRuntime';
import StudyPage from '@/pages/StudyPage';
import AboutPage from '@/pages/AboutPage';
import NotFoundPage from '@/pages/NotFoundPage';
import AdminPage from '@/pages/AdminPage';
import AgentsPage from '@/pages/AgentsPage';
import SignIn from '@/features/auth/SignIn';
import PracticePage from '@/pages/PracticePage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RouteRecorder />
          <VoiceRuntime />
          <GuideMount />
          <FeedbackWidgetMount />
          <Routes>
            <Route path="/" element={<StudyPage />} />
            <Route path="/lesson/:n/run" element={<StudyPage />} />
            <Route path="/lesson/:n" element={<StudyPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
