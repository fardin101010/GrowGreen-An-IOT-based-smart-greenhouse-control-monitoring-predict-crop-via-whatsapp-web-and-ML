import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { googleRegister } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async () => {
    try {
      await googleRegister();
      navigate("/login");
    } catch (err) {
      console.error(err);
      alert("Registration failed. You must register using OTP first.");
    }
  };

  return (
    <main className="container-tight min-h-screen flex items-center justify-center py-16">
      {/* soft brand auras */}
      <div className="auras">
        <div className="aura aura--brand -top-40 left-1/2 h-96 w-96 -translate-x-1/2" />
        <div className="aura aura--brand2 bottom-0 right-10 h-72 w-72" />
      </div>

      <section className="card w-full max-w-md p-8 shadow-[var(--shadow-glow)]">
        <div className="mb-6 text-center">
          <img src="/logo.png" alt="GrowGreen" className="mx-auto h-12 w-12" />
          <h1 className="mt-3 text-2xl font-bold tracking-tight">
            <span style={{ color: "var(--color-brand)" }}>GrowGreen</span>{" "}
            Registration
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Google registration is allowed only after OTP verification.
          </p>
        </div>

        <button onClick={handleRegister} className="btn-primary w-full">
          <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded bg-white">
            <svg viewBox="0 0 24 24" width="14" height="14">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.2-1.7 3.5-5.5 3.5-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.4 2.5 14.4 1.6 12 1.6 6.9 1.6 2.8 5.7 2.8 10.8S6.9 20 12 20c6.9 0 9.5-4.8 9.5-7.3 0-.5 0-.8-.1-1.1H12z"
              />
            </svg>
          </span>
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-white/70">
          Not yet registered?{" "}
          <a
            href="/otp-register"
            className="underline"
            style={{ color: "var(--color-brand)" }}
          >
            Register with OTP
          </a>
        </p>
      </section>
    </main>
  );
};

export default Register;
