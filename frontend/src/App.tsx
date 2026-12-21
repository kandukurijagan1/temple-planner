import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { AppShell } from '@/layouts/AppShell';
import { SplashOverlay } from '@/layouts/SplashOverlay';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { HomePage } from '@/pages/HomePage';
import { DiscoverPage } from '@/pages/DiscoverPage';
import { MapPage } from '@/pages/MapPage';
import { TempleDetailPage } from '@/pages/TempleDetailPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { NavigationPage } from '@/pages/NavigationPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { useAppStore } from '@/stores/useAppStore';
import { initNativeShell } from '@/utils/nativeInit';
import { ensureNativeStorageMigrated } from '@/utils/storage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AndroidBackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let handlePromise = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (location.pathname !== '/' && location.pathname !== '/onboarding') {
        if (canGoBack || window.history.length > 1) {
          navigate(-1);
        } else {
          navigate('/', { replace: true });
        }
        return;
      }
      void CapApp.exitApp();
    });

    return () => {
      void handlePromise.then((h) => h.remove());
    };
  }, [navigate, location.pathname]);

  return null;
}

export function App() {
  const { i18n } = useTranslation();
  const language = useAppStore((s) => s.language);

  useEffect(() => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
  }, [i18n, language]);

  useEffect(() => {
    void ensureNativeStorageMigrated();
    void initNativeShell();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AndroidBackButtonHandler />
        <SplashOverlay />
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/temples/:slug" element={<TempleDetailPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/navigate" element={<NavigationPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
