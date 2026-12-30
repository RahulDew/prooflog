import { SignedInOnly } from "./auth/SignedInOnly";
import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { Menu, X, Sun, Moon } from "lucide-react";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";
import { cn } from "../lib/utils";
import { NavbarAuthControls } from "./auth/NavbarAuthControls";

export function Navbar({ className }: { className?: string }) {
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => setOpen(false);
    const dismissOutside = (event: Event) => {
      if (!nav.current?.contains(event.target as Node)) close();
    };
    desktop.addEventListener("change", close);
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
    };
  }, [open]);
  return (
    <nav
      ref={nav}
      aria-label="Main"
      className={cn("site-nav", className)}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1192px] items-center justify-between px-3 sm:px-5">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
        >
          <img src="/svg/logo.svg" alt="" width={32} height={32} />
          {NAVBAR_CONTENT.logoText}
        </Link>
        <div className="flex items-center gap-1 sm:gap-3 lg:order-last">
          <NavbarAuthControls />
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-10 place-items-center rounded-lg hover:bg-secondary"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            ref={toggle}
            className="grid size-10 place-items-center rounded-lg hover:bg-secondary lg:hidden"
            aria-controls="site-links"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div
          id="site-links"
          className={cn("nav-links", !open && "max-lg:hidden")}
        >
          {NAVBAR_CONTENT.navLinks
            .filter((link) => link.path !== "/")
            .map((link) => {
              const item = (
                <NavLink
                  key={link.path}
                  to={link.path}
                  onClick={() => setOpen(false)}
                >
                  {link.name}
                </NavLink>
              );
              return link.path === "/verification" ? (
                <SignedInOnly key={link.path}>{item}</SignedInOnly>
              ) : (
                item
              );
            })}
        </div>
      </div>
    </nav>
  );
}
