import React from "react";

const fmt = (v) => {
  if (v === null || v === undefined || v === "") return "--";
  if (typeof v === "number") return Number.isInteger(v) ? v : v.toFixed(2);
  return String(v);
};

const SensorCard = ({ title, value, unit }) => {
  return (
    <div className="card p-5 text-center shadow-[var(--shadow-glow)] transition hover:bg-white/[0.08]">
      <h3 className="text-sm font-medium text-white/70">{title}</h3>
      <div className="mt-2 flex items-end justify-center gap-1">
        <span
          className="text-3xl font-semibold leading-none"
          style={{ color: "var(--color-brand)" }}
        >
          {fmt(value)}
        </span>
        {unit ? (
          <span className="pb-1 text-sm text-white/60">{unit}</span>
        ) : null}
      </div>
    </div>
  );
};

export default SensorCard;
