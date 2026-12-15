import { unzipSync } from 'fflate'
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('public/voice', { recursive: true })
for (const file of readdirSync('voices').filter((x) => x.endsWith('.zip'))) {
  const clips = unzipSync(readFileSync('voices/' + file))
  for (const [key, bytes] of Object.entries(clips)) {
    if (!/^[a-z0-9-]+\.mp3$/i.test(key) || bytes.length < 1000) throw new Error(file)
    writeFileSync('public/voice/' + key, bytes)
  }
}
