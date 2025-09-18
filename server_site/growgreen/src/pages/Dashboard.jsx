// src/pages/Dashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import SensorCard from "../components/SensorCard";
import Suggestions from "../components/Suggestions";
import DataChart from "../components/DataChart";
import DeviceState from "../components/DeviceState";
import { useAuth } from "../context/AuthContext";
import { getAuth } from "firebase/auth";

// helper: newest row that has ALL requested keys
const latestWith = (rows, keys) => {
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (keys.every((k) => r[k] !== null && r[k] !== undefined)) return r;
  }
  return rows[rows.length - 1] || {};
};

async function getFreshToken() {
  const fbUser = getAuth().currentUser;
  if (fbUser) {
    try {
      return await fbUser.getIdToken(true);
    } catch {}
  }
  return localStorage.getItem("gg_token") || "";
}

const Dashboard = () => {
  const { user } = useAuth();
  const [sensorData, setSensorData] = useState([]);
  const [kpiRow, setKpiRow] = useState(null);
  const [latestDeviceState, setLatestDeviceState] = useState({});
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.email) return;

    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = await getFreshToken();
        const cfg = {
          headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
            "Content-Type": "application/json",
          },
        };

        // Make sure backend session knows our email for WS saves
        try {
          await axios.post("/session/attach", { email: user.email }, cfg);
        } catch {}

        const [listRes, oneRes, deviceRes] = await Promise.all([
          axios.get("/sensors/latest/60", cfg),
          axios.get("/sensors/latest/1", cfg),
          axios.get("/devices/current", cfg).catch(() => ({ data: {} })),
        ]);

        const rows = Array.isArray(listRes.data) ? listRes.data : [];
        const formatted = rows
          .map((entry) => ({
            ...entry,
            time: entry?.timestamp
              ? new Date(entry.timestamp).toLocaleTimeString()
              : "--",
          }))
          .reverse();

        const newest = Array.isArray(oneRes.data)
          ? oneRes.data[0]
          : oneRes.data;

        if (!cancelled) {
          setSensorData(formatted);
          setKpiRow(newest || null);
          setLatestDeviceState(deviceRes.data || {});
        }

        try {
          const predRes = await axios.get("/api/ml/predict/crop", cfg);
          if (!cancelled) setPrediction(predRes.data || null);
        } catch {
          if (!cancelled) setPrediction(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.response?.data?.error || "Failed to load data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    const t = setInterval(load, 6000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [user?.email]);

  const latest = sensorData[sensorData.length - 1] || {};

  const rowSolar =
    kpiRow?.solarVoltage != null
      ? kpiRow
      : latestWith(sensorData, ["solarVoltage"]);
  const rowN = kpiRow?.N != null ? kpiRow : latestWith(sensorData, ["N"]);
  const rowP = kpiRow?.P != null ? kpiRow : latestWith(sensorData, ["P"]);
  const rowK = kpiRow?.K != null ? kpiRow : latestWith(sensorData, ["K"]);

  return (
    <main className="container-tight space-y-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome,{" "}
            <span style={{ color: "var(--color-brand)" }}>
              {user?.displayName || user?.email || "User"}
            </span>
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Live greenhouse telemetry & ML insights
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/15 p-3 text-red-200">
          {error}
        </div>
      )}
      {loading && (
        <div className="flex items-center gap-2 text-white/70">
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/20"
            style={{ borderTopColor: "var(--color-brand)" }}
          />
          Loading data…
        </div>
      )}

      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <SensorCard title="Temperature" value={latest.temperature} unit="°C" />
        <SensorCard title="Humidity" value={latest.humidity} unit="%" />
        <SensorCard
          title="Soil Moisture"
          value={latest.soilMoisture}
          unit="%"
        />
        <SensorCard title="Gas Level" value={latest.gas} unit="ppm" />
        <SensorCard title="Light Intensity" value={latest.light} unit="lux" />

        <SensorCard
          title="Solar Voltage"
          value={rowSolar.solarVoltage}
          unit="V"
        />
        <SensorCard title="Nitrogen (N)" value={rowN.N} unit="ppm" />
        <SensorCard title="Phosphorus (P)" value={rowP.P} unit="ppm" />
        <SensorCard title="Potassium (K)" value={rowK.K} unit="ppm" />
      </section>

      <DataChart data={sensorData} />
      <DeviceState data={latestDeviceState} />
      <Suggestions data={latest} />

      <section className="card p-6 shadow-[var(--shadow-glow)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Crop Recommendation</h2>
          <span className="chip">Model</span>
        </div>

        {!prediction?.crop ? (
          <p className="text-sm text-white/70">Waiting for a recommendation…</p>
        ) : (
          <>
            <div
              className="text-2xl font-bold"
              style={{ color: "var(--color-brand)" }}
            >
              {prediction.crop}
            </div>
            {Array.isArray(prediction.top) && prediction.top.length > 0 && (
              <div className="mt-3">
                <div className="text-sm font-medium mb-1 text-white/80">
                  Top matches
                </div>
                <ul className="list-disc ml-5 text-sm">
                  {prediction.top.slice(0, 5).map((t) => (
                    <li key={t.label}>
                      {t.label}
                      {typeof t.prob === "number"
                        ? ` — ${(t.prob * 100).toFixed(1)}%`
                        : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {prediction.using?.length ? (
              <p className="mt-3 text-xs text-white/60">
                Features: {prediction.using.join(", ")}
              </p>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
};

export default Dashboard;
