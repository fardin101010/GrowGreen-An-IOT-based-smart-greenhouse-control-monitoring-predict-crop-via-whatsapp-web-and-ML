import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function DataChart({ data }) {
  return (
    <section className="card p-6 shadow-[var(--shadow-glow)]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Environment Trends</h3>
        <span className="chip">Last 24h</span>
      </div>

      <div className="w-full h-80 md:h-96">
        <ResponsiveContainer>
          <LineChart
            data={data}
            margin={{ top: 10, right: 20, bottom: 0, left: -10 }}
          >
            <CartesianGrid
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="time"
              tick={{ fill: "rgba(255,255,255,0.65)", fontSize: 12 }}
              axisLine={{ stroke: "rgba(255,255,255,0.15)" }}
              tickLine={{ stroke: "rgba(255,255,255,0.15)" }}
            />
            <YAxis
              tick={{ fill: "rgba(255,255,255,0.65)", fontSize: 12 }}
              axisLine={{ stroke: "rgba(255,255,255,0.15)" }}
              tickLine={{ stroke: "rgba(255,255,255,0.15)" }}
            />
            <Tooltip
              contentStyle={{
                background: "rgba(0,0,0,0.85)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "12px",
                color: "#fff",
                backdropFilter: "blur(8px)",
              }}
              labelStyle={{ color: "rgba(255,255,255,0.7)" }}
              cursor={{ stroke: "rgba(255,255,255,0.15)" }}
            />
            <Legend
              wrapperStyle={{ color: "rgba(255,255,255,0.7)" }}
              iconType="circle"
            />

            <Line
              type="monotone"
              dataKey="temperature"
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
              name="Temperature (°C)"
            />
            <Line
              type="monotone"
              dataKey="humidity"
              stroke="#60a5fa"
              strokeWidth={2}
              dot={false}
              name="Humidity (%)"
            />
            <Line
              type="monotone"
              dataKey="soilMoisture"
              stroke="var(--color-brand)"
              strokeWidth={2}
              dot={false}
              name="Soil Moisture (%)"
            />
            <Line
              type="monotone"
              dataKey="gas"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
              name="Gas (ppm)"
            />
            <Line
              type="monotone"
              dataKey="light"
              stroke="var(--color-brand-2)"
              strokeWidth={2}
              dot={false}
              name="Light Intensity (lux)"
            />

            {/* Optional: comment out if you don't want them on the chart */}
            <Line
              type="monotone"
              dataKey="solarVoltage"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
              name="Solar (V)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
