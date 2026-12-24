import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

/**
 * The example module in the clinic's frame (`npm run build:harness`; docs/features/foundation/tech.md), outside the
 * production build: the run's API serves it at `/__harness/foundation/`.
 */
export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    base: "/__harness/foundation/",
    publicDir: false,
    plugins: [react(), tailwindcss()],
    server: {port: 5812, strictPort: true},
    preview: {port: 5812, strictPort: true},
    build: {
        outDir: fileURLToPath(new URL("../../../dist-harness/foundation", import.meta.url)),
        emptyOutDir: true,
    },
});
