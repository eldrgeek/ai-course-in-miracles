import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ToastProvider } from '@/lib/toast';
import GuideMount from '@/components/GuideMount';
import FeedbackWidgetMount from '@/components/FeedbackWidgetMount';
import RouteRecorder from '@/components/RouteRecorder';
import Home from '@/pages/Home';
import LessonPage from '@/pages/LessonPage';
import AdminPage from '@/pages/AdminPage';
import AgentsPage from '@/pages/AgentsPage';
import SignIn from '@/features/auth/SignIn';

// App shell — every SOMA-APP-STANDARD affordance is mounted once here so a
// forked app inherits all of it by default:
//   AuthProvider          §4  SOMA Auth
//   RouteRecorder         §12 resume-where-you-left-off
//   GuideMount            §7  tour overlay (CDN, consume-don't-fork)
//   FeedbackWidgetMount   §8  soma-feedback clarify/build-intent widget
//   ToastProvider         §10 action feedback / no silent success
export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RouteRecorder />
          <GuideMount />
          <FeedbackWidgetMount />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/lesson/:n" element={<LessonPage />} />
            <Route path="/sign-in" element={<SignIn />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/agents" element={<AgentsPage />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
