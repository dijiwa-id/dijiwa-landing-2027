// Copies the Basis Universal transcoder (needed by KTX2Loader) into public/basis.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname)), '..')
const src = path.join(root, 'node_modules/three/examples/jsm/libs/basis')
const dst = path.join(root, 'public/basis')
if (!fs.existsSync(src)) { console.warn('[basis] transcoder not found, skipping'); process.exit(0) }
fs.mkdirSync(dst, { recursive: true })
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) fs.copyFileSync(path.join(src, f), path.join(dst, f))
console.log('[basis] transcoder copied')
