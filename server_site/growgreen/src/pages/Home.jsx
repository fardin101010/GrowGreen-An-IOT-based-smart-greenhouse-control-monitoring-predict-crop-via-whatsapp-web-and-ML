import React from "react";
import { FaDatabase, FaChartBar, FaCogs } from "react-icons/fa";

export default function Home() {
  return (
    <main className="flex-grow">
      {/* Hero / intro */}
      <section className="relative">
        <div className="auras">
          <div className="aura aura--brand -top-40 left-1/2 h-96 w-96 -translate-x-1/2" />
          <div className="aura aura--brand2 bottom-0 right-10 h-72 w-72" />
        </div>
        <div className="container-tight section-pad">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
                Smart greenhouse,{" "}
                <span style={{ color: "var(--color-brand)" }}>beautifully</span>{" "}
                monitored.
              </h1>
              <p className="mt-4 max-w-prose text-white/70">
                Real-time sensors, ML-based suggestions, and device control —
                wrapped in a sleek, modern UI.
              </p>
            </div>
            <div className="card p-4 shadow-[var(--shadow-glow)]">
              <img src="/logo1.png" alt="GrowGreen" className="rounded-xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Sensor Images Grid */}
      <section className="container-tight py-10">
        <h2 className="mb-6 text-center text-2xl font-semibold">
          Sensors we use
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="glass p-6 text-center transition hover:bg-white/[0.09]">
            <img src="dht21.jpg" alt="DHT21 Sensor" className="mx-auto h-40" />
            <p className="mt-3 font-semibold text-white/80">
              DHT21 – Temperature & Humidity Sensor
            </p>
          </div>
          <div className="glass p-6 text-center transition hover:bg-white/[0.09]">
            <img
              src="soil moisture.png"
              alt="Soil Moisture Sensor"
              className="mx-auto h-40"
            />
            <p className="mt-3 font-semibold text-white/80">
              Soil Moisture Sensor
            </p>
          </div>
          <div className="glass p-6 text-center transition hover:bg-white/[0.09]">
            <img src="mq5.png" alt="MQ5 Gas Sensor" className="mx-auto h-40" />
            <p className="mt-3 font-semibold text-white/80">MQ5 – Gas Sensor</p>
          </div>
          <div className="glass p-6 text-center transition hover:bg-white/[0.09]">
            <img
              src="ultrasonic.jpg"
              alt="Ultrasonic Sensor"
              className="mx-auto h-40"
            />
            <p className="mt-3 font-semibold text-white/80">
              Ultrasonic Distance Sensor
            </p>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="container-tight pb-16">
        <div className="card p-8">
          <h2 className="text-center text-3xl font-bold">About GrowGreen</h2>
          <p className="mx-auto mt-3 max-w-3xl text-center text-white/70">
            GrowGreen is an IoT-based smart greenhouse monitoring and
            controlling system that helps you automate and optimize plant care.
            Using real-time sensor data, it suggests actions and helps keep your
            crops healthy.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6 text-center md:grid-cols-3">
            <div className="glass p-6">
              <FaDatabase
                className="mx-auto mb-3 text-5xl"
                style={{ color: "var(--color-brand)" }}
              />
              <p className="font-semibold">Collect</p>
            </div>
            <div className="glass p-6">
              <FaChartBar className="mx-auto mb-3 text-5xl text-blue-400" />
              <p className="font-semibold">Analyze</p>
            </div>
            <div className="glass p-6">
              <FaCogs className="mx-auto mb-3 text-5xl text-yellow-400" />
              <p className="font-semibold">Act</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
