/// <reference types="vitest/config" />
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import {firstPaint} from './tools/firstPaint.ts'
import {notices} from './tools/notices/notices.ts'

/**
 * The pure-logic files (design M1.6 D3 "Frontend rules", plus the other pure modules with rules): each must reach the
 * D5 coverage gate on its own (lines ≥ 95%, branches ≥ 90%). StrykerJS mutates them (stryker.config.json `mutate`,
 * which also has features/protocols/editorItem.ts: tested, but 1 of its 8 branches is an unreachable `?? 0`).
 */
const PURE_LOGIC = [
    'src/features/dosing/types.ts',
    'src/features/dosing/dosingText.ts',
    'src/features/dosing/taper.ts',
    'src/features/prescription/prescriptionText.ts',
    'src/features/prescription/usePrescriptionLines.ts',
    'src/features/roles/permissionChoice.ts',
    'src/api/errors.ts',
    'src/api/dataScope.ts',
    'src/app/chunkReload.ts',
    'src/hooks/useSingleFlight.ts',
    'src/utils/clipboard.ts',
    'src/features/drugs/components/drugTreeModel.ts',
    'src/features/drugs/pages/drugListParams.ts',
    'src/features/printTemplates/layout.ts',
    'src/features/printTemplates/unsavedGuard.ts',
    'src/features/printTemplates/functions.ts',
    'src/features/printTemplates/printHtml.ts',
    'src/features/printTemplates/pagination.ts',
    'src/features/printTemplates/dragGeometry.ts',
    'src/features/printTemplates/layoutHistory.ts',
    'src/features/printTemplates/testPrintSample.ts',
    'src/features/attachments/functions.ts',
    'src/ui/theme/derive.ts',
    'src/ui/list/lines.ts',
    'src/ui/list/useOneStop.ts',
    'src/ui/list/useNewLines.ts',
    'src/ui/block/focusAfter.ts',
    'src/features/foundation/profile/details.ts',
    'src/features/foundation/profile/useAskBeforeLeaving.ts',
    'src/features/foundation/profile/useClinicProfile.ts',
    'src/features/foundation/contract/formatDay.ts',
    'src/features/staffing/contract/useOneAnswer.ts',
    'src/features/staffing/contract/neverLocks.ts',
    'src/utils/leaveCheck.ts',
    'src/hooks/useLoaded.ts',
    'src/features/foundation/contract/useSaveOnce.ts',
    'src/features/foundation/contract/useClinicDay.ts',
    'src/features/foundation/profile/ClinicProfileForm.tsx',
    'src/features/staffing/contract/StaffCardItems.tsx',
    'src/ui/block/ErrorBlock.tsx',
    'src/ui/list/LineName.tsx',
    'src/app/SetupRoute.tsx',
]

// https://vite.dev/config/
export default defineConfig({
    build: {
        outDir: '../ClinicHub.Api/wwwroot',
        emptyOutDir: true,
    },
    plugins: [
        react(),
        tailwindcss(),
        firstPaint(),
        notices(),
    ],
    server: {
        // Same origin as the SPA in development, so the refresh cookie (SameSite=Strict) is sent
        proxy: {
            '/api': 'http://localhost:5000',
        },
    },
    // Vitest (unit + component tests next to the code: src/**/*.test.ts(x); helpers in src/test)
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}'],
        setupFiles: ['src/test/setup.ts'],
        // Node's own (empty) Web Storage would hide jsdom's localStorage/sessionStorage (Node ≥ 25 turns it on)
        execArgv: ['--no-experimental-webstorage'],
        // Tests must not depend on their order
        sequence: {shuffle: true},
        // Half the cores: jsdom + MUI tests are CPU-bound, and with a worker per core a busy machine (another run
        // beside this one, a build) slows every test down several times; half keeps the same total time
        maxWorkers: '50%',
        // Component tests drive MUI with real events: a few seconds each, several times that on a busy machine;
        // never stuck. Waits (findBy…, waitFor) get 20 s: src/test/setup.ts
        testTimeout: 60_000,
        coverage: {
            provider: 'v8',
            reportsDirectory: '../artifacts/coverage/frontend',
            reporter: ['json-summary', 'html', 'text-summary'],
            include: ['src/**/*.{ts,tsx}'],
            exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/*.d.ts', 'src/main.tsx'],
            // One entry per file: a file pattern's thresholds apply to the files it matches
            // A CI part (--shard) holds only some tests: CI's merge of the parts judges them, against all the tests
            thresholds: process.argv.some(arg => arg.startsWith('--shard')) ? {} : Object.fromEntries(PURE_LOGIC.map(file => [file, {lines: 95, branches: 90}])),
        },
    },
})
