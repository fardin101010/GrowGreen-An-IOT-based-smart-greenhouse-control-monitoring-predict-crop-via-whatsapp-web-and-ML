// components/PrivateRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div
          className="h-6 w-6 animate-spin rounded-full border-2 border-white/20"
          style={{ borderTopColor: "var(--color-brand)" }}
        />
        <p className="ml-3 text-white/70">Loading…</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" />;
}
