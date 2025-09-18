import React from "react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5 bg-black/40 backdrop-blur">
      <div className="container-tight py-8 text-sm">
        <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
          <div className="text-white/70">
            © All rights reserved by Fardin & Rakib
          </div>
          <a href="mailto:fardinahmedashan@gmail.com" className="btn-outline">
            📧 Contact Us
          </a>
        </div>
      </div>
    </footer>
  );
}
