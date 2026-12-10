import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import cloudinaryAssetsHandler from "./api/cloudinary-assets.js";
import cloudinarySignHandler from "./api/cloudinary-sign.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  Object.assign(process.env, env);

  return {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/node_modules/@supabase/")) {
              return "supabase-vendor";
            }
            if (
              id.includes("/node_modules/react/") ||
              id.includes("/node_modules/react-dom/") ||
              id.includes("/node_modules/scheduler/")
            ) {
              return "react-vendor";
            }
          },
        },
      },
    },
    plugins: [
      react(),
      {
        name: "local-cloudinary-api",
        configureServer(server) {
          server.middlewares.use("/api/cloudinary-assets", (req, res) => {
            return cloudinaryAssetsHandler(req, res);
          });
          server.middlewares.use("/api/cloudinary-sign", (req, res) => {
            return cloudinarySignHandler(req, res);
          });
        },
      },
    ],
  };
});
