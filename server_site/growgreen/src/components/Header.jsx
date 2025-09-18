// src/components/Header.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";

export default function Header() {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); // assumes AuthContext exposes { user, logout }

  const handleLogout = async () => {
    const token = localStorage.getItem("gg_token");
    try {
      // Tell backend we're logging out so it can log "logged out <email>"
      if (token) {
        await axios.post(
          "/auth/logout",
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      // App-level logout (e.g., Firebase signOut), if provided
      if (typeof logout === "function") {
        await logout();
      }
    } catch (e) {
      console.warn("Logout call failed; proceeding to clear token.", e);
    } finally {
      localStorage.removeItem("gg_token");
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-black/30 backdrop-blur">
      <nav className="container-tight flex items-center justify-between py-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo.png" alt="GrowGreen Logo" className="h-8 w-8" />
          <span
            className="text-xl font-bold tracking-tight"
            style={{ color: "var(--color-brand)" }}
          >
            GrowGreen
          </span>
        </Link>

        {/* Links / CTAs */}
        <div className="flex items-center gap-3">
          {/* About Us always visible */}
          <Link
            to="/"
            className="hidden text-sm text-white/70 hover:text-white md:inline"
          >
            About Us
          </Link>

          {user ? (
            <>
              {/* Quick link to dashboard when logged in */}
              <Link
                to="/dashboard"
                className="hidden text-sm text-white/70 hover:text-white md:inline"
              >
                Dashboard
              </Link>

              {/* Tiny user chip (email) */}
              <span className="chip hidden md:inline">
                {user.displayName || user.email || "User"}
              </span>

              {/* Logout replaces Login when authenticated */}
              <button onClick={handleLogout} className="btn-outline">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/register" className="btn-primary">
                Register
              </Link>
              <Link to="/login" className="btn-outline">
                Login
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
