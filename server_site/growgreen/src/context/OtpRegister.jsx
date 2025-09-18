// src/context/OtpRegister.jsx
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

const OtpRegister = () => {
  const { requestOtp, verifyOtp } = useAuth();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState(1);

  const handleRequestOtp = async () => {
    await requestOtp(email);
    setStep(2);
  };

  const handleVerifyOtp = async () => {
    const success = await verifyOtp(email, otp);
    if (success) {
      alert("✅ Registered and logged in via OTP");
    }
  };

  return (
    <main className="container-tight">
      <div className="relative mx-auto mt-16 max-w-md">
        {/* soft green aura */}
        <div
          className="pointer-events-none absolute -inset-10 -z-10 blur-3xl"
          style={{
            background:
              "color-mix(in oklch, var(--color-brand) 20%, transparent)",
          }}
        />
        <section className="card p-6 shadow-[var(--shadow-glow)]">
          {/* Header */}
          <h2 className="text-2xl font-bold tracking-tight">
            <span style={{ color: "var(--color-brand)" }}>Register</span> with
            OTP
          </h2>
          <p className="mt-1 text-sm text-white/70">
            A quick, passwordless way to get started.
          </p>

          {/* Step chips */}
          <div className="mt-4 flex items-center gap-2 text-xs">
            <span
              className={`chip ${
                step === 1
                  ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                  : ""
              }`}
            >
              1. Email
            </span>
            <span className="text-white/30">→</span>
            <span
              className={`chip ${
                step === 2
                  ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                  : ""
              }`}
            >
              2. OTP
            </span>
          </div>

          {/* Body */}
          <div className="mt-6">
            {step === 1 ? (
              <div className="space-y-4">
                <label className="block text-sm text-white/70">
                  Email address
                  <input
                    type="email"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:ring-2"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                <button
                  onClick={handleRequestOtp}
                  className="btn-primary w-full"
                >
                  Send OTP
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3 text-sm">
                  OTP sent to{" "}
                  <strong className="text-white">
                    {email || "your email"}
                  </strong>
                </div>

                <label className="block text-sm text-white/70">
                  One-time password
                  <input
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:ring-2"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                </label>

                <button
                  onClick={handleVerifyOtp}
                  className="btn-primary w-full"
                >
                  Verify OTP
                </button>

                <div className="flex items-center justify-between text-xs text-white/60">
                  <button
                    type="button"
                    className="btn-outline px-3 py-1.5"
                    onClick={() => setStep(1)}
                  >
                    ← Back
                  </button>
                  <span>Didn’t get it? Check spam folder.</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

export default OtpRegister;
