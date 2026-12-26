// usage: node scripts/compress.mjs <build folder> ; packs the text files as tightly as they go, for nginx.conf: brotli copies under br/, gzip ones next to each file
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, gzip } from 'node:zlib'

const dir = process.argv[2]
const files = (await readdir(path.join(dir, 'assets'), { recursive: true })).filter((f) => /\.(js|css|json|svg|glb)$/.test(f))
await Promise.all(files.map(async (file) => {
  const from = path.join(dir, 'assets', file), to = path.join(dir, 'br/assets', file)
  const body = await readFile(from)
  await mkdir(path.dirname(to), { recursive: true })
  await Promise.all([
    promisify(brotliCompress)(body).then((packed) => writeFile(to, packed)),
    promisify(gzip)(body, { level: 9 }).then((packed) => writeFile(`${from}.gz`, packed)),
  ])
}))
