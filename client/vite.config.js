import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const apiProxy = {
  "/api": {
    target: "http://127.0.0.1:5000",
    changeOrigin: true,
    // The browser talks to the Vite dev origin, so drop its Origin header
    // instead of letting the strict API CORS allow-list reject local previews.
    configure(proxy) {
      proxy.on("proxyReq", (proxyReq) => proxyReq.removeHeader("origin"));
    },
  },
};

// Optional: allow tunnel/preview hostnames without hard-coding them in source.
const allowedHosts = (process.env.VITE_ALLOWED_HOSTS || "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    proxy: apiProxy,
    ...(allowedHosts.length ? { allowedHosts } : {}),
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
    proxy: apiProxy,
  },
});
