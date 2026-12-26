// Give the local review its own loopback origin and persistent, ignored
// directory. Use the release policy and deck catalog with no live accounts.
import path from 'node:path'
process.env.PORT = '45174'
process.env.RELAY_LOCAL_PROGRESSION = 'release'
process.env.RELAY_LOCAL_DATA_DIR = path.resolve(import.meta.dirname,'../.relay-online/ferry-review')
await import('../server.mjs')
