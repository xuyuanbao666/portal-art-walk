import {writeFile,readFile,readdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {assemble} from './walk/assemble.mjs'
const index=await readFile('dist/index.html','utf8')
const ids=Array.from(index.matchAll(/\sid="([^"]+)"/g),m=>m[1])
assert.equal(ids.length,new Set(ids).size,'Duplicate control identifier')
assert(!/(?:href|src)="\//.test(index),'The site needs relative asset URLs.')
const files=await readdir('dist/packs')
const catalog=JSON.parse(await readFile('src/catalog.json','utf8'))
const expected=Object.values(catalog).flatMap(f=>f.parts.map(p=>p.key))
assert.deepEqual(files.sort(),expected.sort())
// Browsers retrieve the media-session artwork again when audio starts.
// Inline the small emblem to avoid an extra round trip during movement.
const logo='data:image/svg+xml;base64,'+(await readFile('dist/iris.svg')).toString('base64')
await writeFile('dist/full.html',index.replaceAll('"./iris.svg"','"'+logo+'"'))
await assemble('dist/index.html')
const start=await readFile('dist/index.html','utf8')
const controls=Array.from(start.matchAll(/\sid="([^"]+)"/g),m=>m[1])
assert.equal(controls.length,new Set(controls).size,'Duplicate walk control')
assert(!/@@(?:ICON|BOOT|STYLE)@@|(?:href|src)="\//.test(start),'Check the inline walk assets and relative links.')
assert(start.includes('href="./full.html"')&&start.includes('href="./watch/"'))
await writeFile('dist/.nojekyll','\n')
console.log('Ready for hosting under any project subdirectory.')
