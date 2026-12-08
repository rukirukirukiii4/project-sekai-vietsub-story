import { useState, useEffect } from "react";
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
import HomePage from "./pages/HomePage";
import ReaderPage from "./pages/ReaderPage";
import AdminPage from "./pages/AdminPage";
import SideStoryPage from "./pages/SideStoryPage";
import ProfilePage from "./pages/ProfilePage";
import NotFoundPage from "./pages/NotFoundPage";
import ScrollToTopButton from "./components/common/ScrollToTopButton";

export default function App() {
  const [theme, setTheme] = useLocalStorage("sekai_story_theme_v1", "light");
  const [selectedUnit, setSelectedUnit] = useState("all");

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
                    onResetUnit={() => setSelectedUnit("all")}
                  />

                  <main className="flex-1 w-full max-w-[1240px] mx-auto px-5 pt-6 pb-16">
                    <Routes>
                      <Route
                        path="/"
                        element={
                          <HomePage
                            selectedUnit={selectedUnit}
                            onUnitChange={setSelectedUnit}
                          />
                        }
                      />
                      <Route path="/event/:eventId" element={<ReaderPage />} />
                      <Route
                        path="/admin"
                        element={
                          <AdminRoute>
                            <AdminPage />
                          </AdminRoute>
                        }
                      />
                      <Route path="/side-stories" element={<SideStoryPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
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