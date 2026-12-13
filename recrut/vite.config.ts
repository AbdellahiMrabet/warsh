import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Flask API (gevent) listens on localhost:4500, see main.py
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:4500", changeOrigin: true },
    },
  },
});
