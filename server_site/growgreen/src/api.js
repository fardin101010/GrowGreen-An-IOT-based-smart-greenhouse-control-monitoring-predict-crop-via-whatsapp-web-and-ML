// src/api.js
const BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

async function apiGet(path, token) {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `GET ${path} failed with ${res.status}`);
  }
  return res.json();
}

export async function getLatestSensors(token, limit = 1) {
  return apiGet(`/sensors/latest/${limit}`, token);
}

export async function predictCrop(token) {
  return apiGet(`/api/ml/predict/crop`, token);
}
