// src/components/DeviceState.jsx
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { getAuth } from "firebase/auth";

async function getFreshToken() {
  const fbUser = getAuth().currentUser;
  if (fbUser) {
    try {
      return await fbUser.getIdToken(true);
    } catch {}
  }
  return localStorage.getItem("gg_token") || "";
}

const DeviceState = () => {
  const { user } = useAuth();
  const [deviceStates, setDeviceStates] = useState({
    led1: "Unknown",
    led2: "Unknown",
    pump: "Unknown",
    fan: "Unknown",
    window: "Unknown",
  });

  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.email) return;

    const fetchStates = async () => {
      try {
        const token = await getFreshToken();
        const cfg = {
          headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
            "Content-Type": "application/json",
          },
        };
        const res = await axios.get("/devices/current", cfg);
        const data = res.data || {};
        const parsed = {
          led1: data.led1 ? "ON" : "OFF",
          led2: data.led2 ? "ON" : "OFF",
          pump: data.pump ? "ON" : "OFF",
          fan: data.fan ? "ON" : "OFF",
          window: data.window ? "OPEN" : "CLOSED",
        };
        if (alive.current) setDeviceStates(parsed);
      } catch (error) {
        if (error?.response?.status === 401) {
          console.error("❌ Unauthorized fetching /devices/current.");
        } else {
          console.error("❌ Failed to fetch device states:", error);
        }
      }
    };

    fetchStates();
    const interval = setInterval(fetchStates, 5000);
    return () => clearInterval(interval);
  }, [user?.email]);

  const badgeClasses = (status) => {
    if (status === "ON" || status === "OPEN") {
      return "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300";
    }
    if (status === "OFF" || status === "CLOSED") {
      return "border border-red-500/30 bg-red-500/15 text-red-300";
    }
    return "border border-white/15 bg-white/10 text-white/70";
  };

  return (
    <section className="card p-6 shadow-[var(--shadow-glow)]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Device Status</h2>
        <span className="chip flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: "var(--color-brand)" }}
          />
          Live
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(deviceStates).map(([device, status]) => (
          <div
            key={device}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] p-4 transition hover:bg-white/[0.09]"
          >
            <span className="capitalize text-white/80">{device}</span>
            <span className={`chip ${badgeClasses(status)} font-semibold`}>
              {status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default DeviceState;
