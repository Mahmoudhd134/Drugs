import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

/**
 * The gallery of the parts (`npm run build:harness`; docs/design/ui-parts.md), outside the production build like the
 * attachments harness: the run's API serves it at `/__harness/ui/`. `npm run gallery` opens it alone, with no API.
 */
export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    base: "/__harness/ui/",
    publicDir: false,
    plugins: [react(), tailwindcss()],
    server: {port: 5811, strictPort: true},
    preview: {port: 5811, strictPort: true},
    build: {
        outDir: fileURLToPath(new URL("../../../dist-harness/ui", import.meta.url)),
        emptyOutDir: true,
    },
});
