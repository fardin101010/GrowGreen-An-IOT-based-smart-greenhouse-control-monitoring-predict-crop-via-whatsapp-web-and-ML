// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut as firebaseSignOut,
  getIdToken,
} from "firebase/auth";
import auth from "../firebase/firebase.config";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
axios.defaults.baseURL = API;

// Always attach the latest token from localStorage to every request
axios.interceptors.request.use((config) => {
  const t = localStorage.getItem("gg_token");
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

const AuthContext = createContext();

function setAuthToken(token) {
  if (token) {
    axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    localStorage.setItem("gg_token", token);
  } else {
    delete axios.defaults.headers.common["Authorization"];
    localStorage.removeItem("gg_token");
  }
}

function setAuthEmail(email) {
  if (email) localStorage.setItem("gg_email", email);
  else localStorage.removeItem("gg_email");
}

async function attachSession(email) {
  try {
    await axios.post("/session/attach", { email });
  } catch (e) {
    console.warn("Failed to /session/attach:", e?.response?.data || e.message);
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { email, displayName?, photoURL?, otpLogin? }
  const [loading, setLoading] = useState(true);
  const googleProvider = new GoogleAuthProvider();

  // Restore session after reload
  useEffect(() => {
    const token = localStorage.getItem("gg_token");
    const email = localStorage.getItem("gg_email");
    if (token) setAuthToken(token);
    if (email) setUser((u) => u || { email }); // OTP session restore
    setLoading(false);
  }, []);

  // Keep Firebase user in sync + refresh ID token + attach session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) return;

      try {
        const idToken = await getIdToken(currentUser, true);
        setAuthToken(idToken);
        const email = currentUser.email;
        setAuthEmail(email);
        setUser({
          email,
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
        });

        // << attach backend session so WS saves map to this email >>
        await attachSession(email);
      } catch (e) {
        console.error("Failed to refresh Firebase ID token:", e);
      }
    });
    return () => unsubscribe();
  }, []);

  // GOOGLE REGISTER (only allowed if already OTP-whitelisted)
  const googleRegister = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;

      const res = await axios.get(`/users/${email}`);
      if (res.data?.exists) {
        alert("Already registered! Please log in.");
      } else {
        alert("You must register with OTP before using Google login.");
      }
    } catch (err) {
      console.error("Google Register Error:", err);
      alert("Google registration failed.");
    } finally {
      try {
        await firebaseSignOut(auth);
      } catch {}
      setAuthToken(null);
      setAuthEmail(null);
      setUser(null);
      setLoading(false);
    }
  };

  // GOOGLE LOGIN
  const googleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;

      const res = await axios.get(`/users/${email}`);
      if (!res.data?.exists) throw new Error("Not registered");

      const idToken = await getIdToken(result.user, true);
      setAuthToken(idToken);
      setAuthEmail(email);
      setUser({
        email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      });

      await attachSession(email); // << important
      return result.user;
    } catch (err) {
      console.error("Google Login Error:", err);
      try {
        await firebaseSignOut(auth);
      } catch {}
      setAuthToken(null);
      setAuthEmail(null);
      setUser(null);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // OTP: Request
  const requestOtp = async (email) => {
    try {
      await axios.post(`/auth/request-otp`, { email });
      alert("OTP sent to email.");
    } catch (err) {
      alert("Failed to send OTP.");
      console.error(err);
    }
  };

  // OTP: Verify -> backend returns JWT we will use as bearer
  const verifyOtp = async (email, otp) => {
    try {
      const res = await axios.post(`/auth/verify-otp`, { email, otp });
      const token = res.data?.token;
      if (!token) throw new Error("No token returned");
      setAuthToken(token);
      setAuthEmail(email);
      setUser({ email, otpLogin: true });

      await attachSession(email); // << important
      return true;
    } catch (err) {
      alert("Invalid or expired OTP.");
      console.error(err);
      return false;
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth); // ok if not google
    } catch {}
    setAuthToken(null);
    setAuthEmail(null);
    setUser(null);
    try {
      await axios.post("/session/detach");
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        googleRegister,
        googleLogin,
        requestOtp,
        verifyOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export { AuthContext };
