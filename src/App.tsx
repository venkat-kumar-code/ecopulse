import { Component, lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { GlobalPageTransition } from './components/nature/GlobalPageTransition';
import { SeedlingLoader } from './components/nature/SeedlingLoader';

// Code-split secondary public, auth, and heavy authenticated routes (Recharts, Leaflet, etc.)
const SdgsPage = lazy(() => import('./pages/SdgsPage').then((m) => ({ default: m.SdgsPage })));
const SdgDetailPage = lazy(() => import('./pages/SdgDetailPage').then((m) => ({ default: m.SdgDetailPage })));
const SdgQuizPage = lazy(() => import('./pages/SdgQuizPage').then((m) => ({ default: m.SdgQuizPage })));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const HowItWorksPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.HowItWorksPage })));
const PublicCommunityPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PublicCommunityPage })));
const PrivacyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })));
const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const OnboardingPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AiCoachPage = lazy(() => import('./pages/AiCoachPage').then((m) => ({ default: m.AiCoachPage })));
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage })));
const CommunitiesPage = lazy(() => import('./pages/CommunitiesPage').then((m) => ({ default: m.CommunitiesPage })));
const RippleMapPage = lazy(() => import('./pages/RippleMapPage').then((m) => ({ default: m.RippleMapPage })));
const ChallengesLeaderboardPage = lazy(() =>
  import('./pages/ChallengesLeaderboardPage').then((m) => ({ default: m.ChallengesLeaderboardPage }))
);
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const SimulatorPage = lazy(() =>
  import('./pages/ChallengesLeaderboardPage').then((m) => ({ default: m.SimulatorPage }))
);
const ProfileSettingsPage = lazy(() =>
  import('./pages/ProfileSettingsPage').then((m) => ({ default: m.ProfileSettingsPage }))
);
const MemberProfilePage = lazy(() =>
  import('./pages/MemberProfilePage').then((m) => ({ default: m.MemberProfilePage }))
);

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F5EA] grid place-items-center p-6 text-center">
          <div className="max-w-md space-y-3 bg-white p-8 rounded-2xl border border-[#DCE8D5]">
            <h1 className="text-xl font-bold text-[#163D2B]">Something went wrong</h1>
            <p className="text-sm text-[#5C6E63]">Please refresh the page to continue.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#245A3B] text-white text-sm font-semibold"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#F7F5EA] grid place-items-center">
      <SeedlingLoader label="Growing your EcoPulse space..." size="lg" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <PageLoader />;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <GlobalPageTransition>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* EcoPulse Discover (Public) */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/sdgs" element={<SdgsPage />} />
                <Route path="/sdgs/quiz" element={<SdgQuizPage />} />
                <Route path="/sdgs/:id" element={<SdgDetailPage />} />
                <Route path="/community" element={<PublicCommunityPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />

                {/* Auth */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute>
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />

                {/* EcoPulse Action (Authenticated / Demo) */}
                <Route path="/app" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/app/coach" element={<ProtectedRoute><AiCoachPage /></ProtectedRoute>} />
                <Route path="/app/activities" element={<ProtectedRoute><ActivitiesPage /></ProtectedRoute>} />
                <Route path="/app/communities" element={<ProtectedRoute><CommunitiesPage /></ProtectedRoute>} />
                <Route path="/app/map" element={<ProtectedRoute><RippleMapPage /></ProtectedRoute>} />
                <Route path="/app/challenges" element={<ProtectedRoute><ChallengesLeaderboardPage /></ProtectedRoute>} />
                <Route path="/app/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
                <Route path="/app/simulator" element={<ProtectedRoute><SimulatorPage /></ProtectedRoute>} />
                <Route path="/app/profile" element={<ProtectedRoute><ProfileSettingsPage tab="profile" /></ProtectedRoute>} />
                <Route path="/app/member/:userId" element={<ProtectedRoute><MemberProfilePage /></ProtectedRoute>} />
                <Route path="/app/settings" element={<ProtectedRoute><ProfileSettingsPage tab="settings" /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </GlobalPageTransition>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
