import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => (f.parentPath + '/' + f.name).replaceAll('\\', '/').slice(4))
  .sort()
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(readFileSync('dist' + path))
const worker = readFileSync('scripts/worker.js', 'utf8')
const version = hash.update(worker).digest('hex').slice(0, 16)
writeFileSync(
  'dist/sw.js',
  worker
    .replace('VERSION', version)
    .replace(
      'FILES',
      JSON.stringify(
        files.filter((path) => !path.startsWith('/voice/') && !path.startsWith('/engine/')),
      ),
    ),
)
