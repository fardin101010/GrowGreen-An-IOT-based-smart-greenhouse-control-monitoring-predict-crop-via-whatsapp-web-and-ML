import React from "react";

export default function Suggestions({ data = {} }) {
  const {
    temperature = null,
    humidity = null,
    gas = null,
    soilMoisture = null,
    light = null,
    led1 = null,
    pump = null,
    fan = null,
    window: windowOpen = null,
  } = data || {};

  const suggestions = [];
  const TEMP_ON_C = 28.0,
    TEMP_OFF_C = 26.0;
  const HUM_ON_PCT = 80.0,
    HUM_OFF_PCT = 75.0;
  const SOIL_ON_PCT = 35.0,
    SOIL_OFF_PCT = 45.0;
  const LIGHT_RAW_LOW_ON = 200,
    LIGHT_RAW_HIGH_OFF = 700;
  const GAS_OPEN_RAW = 2000,
    GAS_CLOSE_RAW = 1800;

  if (soilMoisture !== null) {
    if (soilMoisture < SOIL_ON_PCT && pump === false)
      suggestions.push("Soil is dry (<35%). Turn ON the pump.");
    else if (soilMoisture >= SOIL_OFF_PCT && pump === true)
      suggestions.push("Soil is adequate (≥45%). Turn OFF the pump.");
  }

  const needCooling =
    (temperature !== null && temperature >= TEMP_ON_C) ||
    (humidity !== null && humidity >= HUM_ON_PCT);
  const safeCooling =
    temperature !== null &&
    temperature <= TEMP_OFF_C &&
    humidity !== null &&
    humidity <= HUM_OFF_PCT;

  if (fan === false && needCooling)
    suggestions.push("Environment is hot/humid. Turn ON the fan.");
  else if (fan === true && safeCooling)
    suggestions.push("Conditions normalized. Turn OFF the fan.");

  if (light !== null) {
    if (light < LIGHT_RAW_LOW_ON && led1 === false)
      suggestions.push("Low light detected. Turn ON the grow light.");
    else if (light >= LIGHT_RAW_HIGH_OFF && led1 === true)
      suggestions.push("Light is sufficient. Turn OFF the grow light.");
  }

  if (gas !== null) {
    if (gas >= GAS_OPEN_RAW && windowOpen === false)
      suggestions.push("High gas level detected. OPEN the window.");
    else if (gas <= GAS_CLOSE_RAW && windowOpen === true)
      suggestions.push("Gas level normal. CLOSE the window.");
  }

  if (humidity !== null && humidity < 30)
    suggestions.push("Low humidity (<30%). Consider light misting.");
  if (temperature !== null && temperature > 35)
    suggestions.push("Very high temperature (>35°C). Ensure cooling/airflow.");

  return (
    <section className="card p-6 shadow-[var(--shadow-glow)]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Suggestions</h2>
        <span className="chip">Live analysis</span>
      </div>

      {suggestions.length ? (
        <ul className="space-y-2">
          {suggestions.map((s, i) => (
            <li
              key={i}
              className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 transition hover:bg-white/[0.09]"
            >
              <span
                className="mt-1 inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full"
                style={{ background: "var(--color-brand)" }}
              />
              <p className="text-sm text-white/85">{s}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4">
          <p className="text-sm text-emerald-300">
            ✅ All conditions look good right now.
          </p>
        </div>
      )}
    </section>
  );
}
