import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
const root=fileURLToPath(new URL('../..',import.meta.url))
const dir=process.env.PACK?path.join(root,'screenshots/players/tmp',process.env.PACK):path.join(root,'public/walk/players')
fs.mkdirSync(dir,{recursive:true})
const target=path.join(dir,'index.js')
const banner='/* Camellia • Mobile cast. Actor, motion credits and build notes in tools/players/README.md. */'
await build({entryPoints:[path.join(root,'tools/players/cast.mjs')],outfile:target,
 format:'esm',bundle:true,platform:'browser',target:'es2020',legalComments:'inline',
 minify:true,banner:{js:banner}})
console.log('Cast',fs.statSync(target).size,'bytes')
