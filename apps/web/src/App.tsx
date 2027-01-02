import { CONNECTED, DASHBOARD_URL, PUBLIC_ONLY } from "./constants/config.constants";
import { lazy, Suspense, useLayoutEffect } from "react";
import { BrowserRouter, Link, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ThemeProvider } from "./context/ThemeContext";
import { ClerkAuthProvider } from "./components/auth/ClerkAuthProvider";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

// Lazy load pages for maximum performance (Code Splitting)
const Home = lazy(() => import("./pages/Home"));
const FormaDemoPage = lazy(() => import("./pages/FormaDemoPage"));
const Docs = lazy(() => import("./pages/Docs"));
const Verification = lazy(() => import("./pages/Verification"));
const Changelog = lazy(() => import("./pages/Changelog"));
const Why = lazy(() => import("./pages/Why"));
const How = lazy(() => import("./pages/How"));
const AppImpact = lazy(() => import("./pages/AppImpact"));
const About = lazy(() => import("./pages/About"));
const SignIn = lazy(() => import("./pages/SignIn"));
const SignUp = lazy(() => import("./pages/SignUp"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

// A lightweight fallback while pages load
const PageLoader = () => (
  <div className="pt-24 min-h-screen flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-orange-500/20 border-t-orange-500 rounded-[4px] animate-spin"></div>
  </div>
);

function RoutePosition() {
  const { hash, key } = useLocation();
  useLayoutEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, key]);
  return null;
}

function AccountRedirect({ path }: { path: string }) {
  useLayoutEffect(() => {
    if (CONNECTED) window.location.replace(DASHBOARD_URL + path);
  }, [path]);
  return CONNECTED ? <PageLoader /> : <Navigate to="/docs#quickstart" replace />;
}

function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
          <BrowserRouter>
            <ClerkAuthProvider>
              <div className="min-h-screen bg-background text-foreground font-sans selection:bg-orange-700 selection:text-white overflow-x-clip">
                <Navbar />
                <Suspense fallback={<PageLoader />}>
                  <RoutePosition />
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/forma-demo" element={<FormaDemoPage />} />
                    <Route path="/docs/*" element={<Docs />} />
                    <Route path="/changelog" element={<Changelog />} />
                    <Route path="/why-prooflog" element={<Why />} />
                    <Route path="/how-it-works" element={<How />} />
                    <Route path="/app-impact" element={<AppImpact />} />
                    <Route path="/about" element={<About />} />
                    {PUBLIC_ONLY ? (
                      <>
                        <Route path="/verification" element={<Navigate to="/docs#sdk-verify" replace />} />
                        <Route path="/sign-in/*" element={<AccountRedirect path="/login" />} />
                        <Route path="/sign-up/*" element={<AccountRedirect path="/sign-up" />} />
                        <Route path="/dashboard/*" element={<AccountRedirect path="/" />} />
                      </>
                    ) : (
                      <>
                        <Route
                          path="/verification"
                          element={
                            <ProtectedRoute pageName="Verification">
                              <Verification />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="/sign-in/*" element={<SignIn />} />
                        <Route path="/sign-up/*" element={<SignUp />} />
                        <Route
                          path="/dashboard"
                          element={
                            <ProtectedRoute>
                              <Dashboard />
                            </ProtectedRoute>
                          }
                        />
                      </>
                    )}
                    <Route path="*" element={
                      <main className="story story-page min-h-screen">
                        <header className="story-intro">
                          <span className="kicker">404</span>
                          <h1>Page not found</h1>
                          <p>Check the address or use one of these links.</p>
                          <div className="story-links">
                            <Link to="/">Back to home</Link>
                            <Link to="/docs">Read the docs</Link>
                          </div>
                        </header>
                      </main>
                    } />
                  </Routes>
                </Suspense>
                <Footer />
              </div>
            </ClerkAuthProvider>
          </BrowserRouter>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
