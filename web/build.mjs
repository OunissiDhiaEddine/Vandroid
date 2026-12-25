//bundles everything that runs inside YouTube's page into one script, which the app injects at document start
//usage: node build.mjs <output file> [version]

import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(fileURLToPath(import.meta.url))
const [ out = path.join(root, 'dist/vandroid.js'), version = 'dev' ] = process.argv.slice(2)

await build({
    entryPoints: [ path.join(root, 'src/index.js') ],
    outfile: path.resolve(out),
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'chrome100',
    charset: 'utf8',
    legalComments: 'none',
    loader: { '.css': 'text', '.svg': 'dataurl' },
    define: { VERSION: JSON.stringify(version) }
})
