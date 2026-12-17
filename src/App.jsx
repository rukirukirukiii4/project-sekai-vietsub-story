import { lazy, Suspense, useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { AuthProvider } from "./contexts/AuthContext";
import { DataProvider } from "./contexts/DataContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { BgmProvider } from "./contexts/BgmContext";
import ErrorBoundary from "./components/common/ErrorBoundary";
import Header from "./components/common/Header";
import Footer from "./components/common/Footer";
import WelcomeSplash from "./components/common/WelcomeSplash";
import AdminRoute from "./components/common/AdminRoute";
import ScrollToTopButton from "./components/common/ScrollToTopButton";

const HomePage = lazy(() => import("./pages/HomePage"));
const ReaderPage = lazy(() => import("./pages/ReaderPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const SideStoryPage = lazy(() => import("./pages/SideStoryPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
import { isSupabaseConfigured } from "./lib/supabase";

export default function App() {
  const [theme, setTheme] = useLocalStorage("sekai_story_theme_v1", "light");
  const [selectedUnits, setSelectedUnits] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5">
        <div className="max-w-lg w-full rounded-2xl bg-surface border-[1.5px] border-rose-500/40 p-7 sekai-shadow space-y-3">
          <h1 className="text-lg font-black text-rose-500">
            Thiếu cấu hình Supabase
          </h1>
          <p className="text-xs text-muted leading-relaxed">
            Ứng dụng yêu cầu bắt buộc 2 biến môi trường{" "}
            <code>VITE_SUPABASE_URL</code> và{" "}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> trong file{" "}
            <code>.env.local</code> (hoặc Environment Variables trên Vercel).
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <NotificationProvider>
            <BrowserRouter>
              <BgmProvider>
                <WelcomeSplash />
                <div className="min-h-screen flex flex-col">
                  <Header
                    isDark={theme === "dark"}
                    onToggleTheme={handleToggleTheme}
                    onResetUnit={() => setSelectedUnits([])}
                  />

                  <main className="flex-1 w-full max-w-[1240px] mx-auto px-3.5 sm:px-5 pt-4 sm:pt-6 pb-16">
                    <Suspense
                      fallback={
                        <div className="py-16 text-center text-sm font-bold text-muted">
                          Đang tải trang...
                        </div>
                      }
                    >
                      <Routes>
                        <Route
                          path="/"
                          element={
                            <HomePage
                              selectedUnits={selectedUnits}
                              onUnitsChange={setSelectedUnits}
                            />
                          }
                        />
                        <Route
                          path="/event/:eventId"
                          element={<ReaderPage />}
                        />
                        <Route
                          path="/admin"
                          element={
                            <AdminRoute>
                              <AdminPage />
                            </AdminRoute>
                          }
                        />
                        <Route
                          path="/side-stories"
                          element={<SideStoryPage />}
                        />
                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    </Suspense>
                  </main>

                  <Footer />
                  <ScrollToTopButton />
                </div>
              </BgmProvider>
            </BrowserRouter>
          </NotificationProvider>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}