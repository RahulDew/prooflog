import { SignedInOnly } from "./auth/SignedInOnly";
import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";
import { cn } from "../lib/utils";
import { NavbarAuthControls } from "./auth/NavbarAuthControls";

export function Navbar({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return (
    <nav
      aria-label="Main"
      className={cn("site-nav", className)}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1192px] items-center justify-between px-5">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
        >
          <img src="/svg/logo.svg" alt="" width={32} height={32} />
          {NAVBAR_CONTENT.logoText}
        </Link>
        <div className="flex items-center gap-3 md:order-last">
          <NavbarAuthControls />
          <button
            ref={toggle}
            className="md:hidden"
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
          className={cn("nav-links", !open && "max-md:hidden")}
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
