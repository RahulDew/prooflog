import { SignedInOnly } from "./auth/SignedInOnly";
import { Link } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { NAVBAR_CONTENT } from "../constants/navbar.constants";
import { FOOTER_CONTENT } from "../constants/footer.constants";

export function Footer() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <footer className="site-footer">
      <div className="mx-auto w-[90%] max-w-6xl">
        <div className="grid grid-cols-2 gap-8 py-12 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-bold"
            >
              <img src="/svg/logo.svg" alt="" width={30} height={30} />
              ProofLog
            </Link>
            <p className="mt-3 max-w-xs">
              Audit logging for teams that need to trace and verify changes in
              their applications.
            </p>
          </div>
          <div>
            <h2>Product</h2>
            {FOOTER_CONTENT.productLinks.map((link) => {
              const item = (
                <Link key={link.path} to={link.path}>
                  {link.name}
                </Link>
              );
              return link.path === "/verification" ? (
                <SignedInOnly key={link.path}>{item}</SignedInOnly>
              ) : (
                item
              );
            })}
          </div>
          <div>
            <h2>Developers</h2>
            <Link to="/changelog">Changelog</Link>
            <a href="https://www.npmjs.com/package/@prooflog/node">
              Node.js SDK
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <a href={NAVBAR_CONTENT.githubUrl}>View ProofLog on GitHub</a>
          <button
            className="inline-flex items-center gap-2"
            onClick={toggleTheme}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            {isDark ? "Light mode" : "Dark mode"}
          </button>
          <a href="#root">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
