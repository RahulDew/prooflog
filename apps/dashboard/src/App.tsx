import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import { DashboardProvider } from "./context/DashboardContext";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Login = lazy(() => import("./pages/Login"));

const PageLoader = () => (
  <div className="pt-24 min-h-screen flex items-center justify-center bg-[#050505]">
    <div className="w-6 h-6 border-2 border-orange-500/20 border-t-orange-500 rounded-[4px] animate-spin"></div>
  </div>
);

function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <DashboardProvider>
            <BrowserRouter>
              <div className="min-h-screen font-sans selection:bg-orange-500 selection:text-white overflow-x-clip">
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                  </Routes>
                </Suspense>
              </div>
            </BrowserRouter>
          </DashboardProvider>
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
