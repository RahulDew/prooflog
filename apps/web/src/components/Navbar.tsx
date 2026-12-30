import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";
import { cn } from "../lib/utils";
import { Button } from "./ui/Button";
import { DASHBOARD_URL } from "../constants/config.constants";
import { NavbarAuthControls } from "./auth/NavbarAuthControls";

export interface NavbarProps {
  className?: string;
}

export function Navbar({ className = "" }: NavbarProps) {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  // Close mobile menu on route changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const navLinks = NAVBAR_CONTENT.navLinks;

  const home = location.pathname === "/";
  return (
    <nav className={cn("site-nav", className)}>
      <div
        className={cn(
          "mx-auto flex h-16 items-center justify-between px-5",
          home ? "max-w-[1192px]" : "max-w-7xl",
        )}
      >
        {/* Brand Logo & Name */}
        <Link to="/" className="group flex items-center gap-3">
          <img
            src="/svg/logo.svg"
            alt="ProofLog Logo"
            width={32}
            height={32}
            className="w-8 h-8"
          />
          <span className="text-lg font-extrabold tracking-tight text-foreground group-hover:opacity-90">
            {NAVBAR_CONTENT.logoText}
          </span>
        </Link>

        {home ? (
          <>
            <div className="hidden gap-7 text-sm md:flex">
              {navLinks
                .filter((link) =>
                  ["/docs", "/verification", "/changelog"].includes(link.path),
                )
                .map((link) => (
                  <Link
                    className="hover:text-blue-600"
                    key={link.path}
                    to={link.path}
                  >
                    {link.name}
                  </Link>
                ))}
              <a
                className="hover:text-blue-600"
                href={NAVBAR_CONTENT.githubUrl}
              >
                GitHub
              </a>
            </div>
            <div className="flex items-center gap-3">
              <a href={DASHBOARD_URL} className="nav-dashboard">
                Dashboard
              </a>
              <button
                className="md:hidden"
                aria-label="Toggle navigation menu"
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
              >
                {isOpen ? <X /> : <Menu />}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Center Nav Links (Desktop) */}
            <div className="hidden items-center gap-1 md:flex">
              {navLinks.map((link) => (
                <NavLink key={link.path} to={link.path} className="nav-item">
                  {link.name}
                </NavLink>
              ))}
            </div>
            {/* Right CTA Actions */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Theme Switcher Button */}
              <Button
                variant="icon"
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                className="w-9 h-9 flex items-center justify-center shrink-0"
              >
                {isDark ? (
                  <Sun size={20} strokeWidth={2} className="text-orange-500" />
                ) : (
                  <Moon size={20} strokeWidth={2} className="text-blue-600" />
                )}
              </Button>

              {/* GitHub Button (Desktop) */}
              <a
                href={NAVBAR_CONTENT.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="nav-github hidden sm:flex"
              >
                <span
                  className="nav-github-icon h-3.5 w-3.5 bg-current"
                  aria-hidden="true"
                />
                {NAVBAR_CONTENT.githubText}
              </a>

              {/* Clerk Authentication Controls (Desktop) */}
              <NavbarAuthControls />

              {/* Mobile Menu Toggle Button */}
              <Button
                variant="icon"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle navigation menu"
                aria-expanded={isOpen}
                className="md:hidden w-9 h-9 p-0"
              >
                {isOpen ? (
                  <X size={16} strokeWidth={2} className="text-orange-500" />
                ) : (
                  <Menu size={16} strokeWidth={2} />
                )}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Mobile Drawer Dropdown Menu */}
      {isOpen && (
        <div className="nav-drawer">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className="nav-item flex items-center justify-between px-4 py-3"
              onClick={() => setIsOpen(false)}
            >
              {({ isActive }) => (
                <>
                  {link.name}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-orange-500"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
          <div className="pt-2">
            <a
              href={NAVBAR_CONTENT.githubUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setIsOpen(false)}
              className="nav-github flex w-full justify-center py-3"
            >
              <span
                className="nav-github-icon h-3.5 w-3.5 bg-current"
                aria-hidden="true"
              />
              GitHub Repository
            </a>
          </div>

          <NavbarAuthControls mobile onNavigate={() => setIsOpen(false)} />
        </div>
      )}
    </nav>
  );
}
