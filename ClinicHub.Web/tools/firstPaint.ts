import {fileURLToPath} from 'node:url'
import {build, type Plugin} from 'vite'

const ENTRY = fileURLToPath(new URL('../src/features/foundation/look/firstPaint.entry.ts', import.meta.url))

/** The script as one piece of plain JavaScript, that waits for no other file. */
const bundle = async () => {
    const result = await build({
        configFile: false,
        publicDir: false,
        logLevel: 'silent',
        build: {write: false, modulePreload: false, rollupOptions: {input: ENTRY, output: {format: 'iife'}}},
    })
    const [output] = Array.isArray(result) ? result : [result]
    if (!('output' in output)) throw new Error('The first paint has no output')
    return output.output[0].code.replace(/<\/script/gi, '<\\/script')
}

/** Puts the first paint into index.html, inside the page, so it draws before the application is even loaded. */
export const firstPaint = (): Plugin => ({
    name: 'clinichub:first-paint',
    transformIndexHtml: {
        order: 'post',
        handler: async () => [{tag: 'script', children: await bundle(), injectTo: 'body-prepend'}],
    },
})
