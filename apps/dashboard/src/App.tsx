import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "./context/ThemeContext";
import { DashboardProvider } from "./context/DashboardContext";
import { ClerkAuthProvider } from "./components/auth/ClerkAuthProvider";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Login = lazy(() => import("./pages/Login"));
const SignUp = lazy(() => import("./pages/SignUp"));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#fbfbfb] dark:bg-[#050505]">
    <div className="w-6 h-6 border-2 border-orange-500/20 border-t-orange-500 rounded-[4px] animate-spin"></div>
  </div>
);

function ProtectedDashboard() {
  return (
    <ProtectedRoute>
      <DashboardProvider>
        <Dashboard />
      </DashboardProvider>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <BrowserRouter>
          <ClerkAuthProvider>
            <div className="min-h-screen font-sans selection:bg-orange-500 selection:text-white overflow-x-clip">
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<ProtectedDashboard />} />
                  <Route path="/dashboard" element={<ProtectedDashboard />} />
                  <Route path="/login/*" element={<Login />} />
                  <Route path="/sign-up/*" element={<SignUp />} />
                </Routes>
              </Suspense>
            </div>
          </ClerkAuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
