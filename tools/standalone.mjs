import {readFile,writeFile,readdir} from 'node:fs/promises'
import {deflateSync,inflateSync} from 'node:zlib'
import {recover} from '../src/recover.mjs'
const root='dist/'
let html=await readFile(root+'full.html','utf8')
const images={}
for(const name of ['gallery','gardens','capture']){
 for(const file of await readdir(root+name)){
  const key=name+'/'+file
  if(name==='models'&&!/\.(glb|bin)$/.test(file)||name==='motion'&&!/\.(prt|bin)$/.test(file)||name==='capture'&&file==='vision_bundle.mjs')continue
  const fileBytes=await readFile(root+key)
  const shouldPack=name==='capture'||name==='models'||(name==='motion'&&file.endsWith('.bin')&&file!=='weave5.bin')
  const packed=shouldPack?deflateSync(fileBytes,{level:4}):null
  const reduce=!!packed&&packed.length<fileBytes.length*.94
  const type=reduce?'application/x-deflate':(name==='motion'||name==='capture'||file.endsWith('.bin'))?'application/octet-stream':name==='models'?'model/gltf-binary':file.endsWith('.webp')?'image/webp':'image/jpeg'
  images[key]='data:'+type+';base64,'+(reduce?packed:fileBytes).toString('base64')
 }
}
const catalog=JSON.parse(await readFile('src/catalog.json','utf8'))
let reference
for(const [key,entry] of Object.entries(catalog)){
 const buf=Buffer.concat(await Promise.all(entry.parts.map(p=>readFile(root+'packs/'+p.key))))
 const outer=entry.zipped?inflateSync(buf):buf
 const raw=recover(Uint8Array.from(outer).buffer,entry.format,entry.base?reference:undefined)
 if(key==='models/wardrobe.glb')reference=raw
 const compressed=entry.zipped&&!key.endsWith('.prt')
 const bytes=compressed?deflateSync(new Uint8Array(raw)):Buffer.from(raw)
 const type=compressed?'application/x-deflate':'application/octet-stream'
 images[key]='data:'+type+';base64,'+bytes.toString('base64')
}
html=html.replace(/<a id="(?:watchPreview|watchIntro|fastReturn)"[^>]*>[^<]*<\/a>/g,'').replace(/<noscript>.*?<\/noscript>/,'')
const icon='data:image/svg+xml;base64,'+(await readFile(root+'iris.svg')).toString('base64')
// Chromium may request the media-session icon again on first sound.
 // All editions should have the tiny badge already in memory.
html=html.replaceAll(/"\.?\/iris\.svg"/g,'"'+icon+'"')
const [,js]=html.match(/src="[./]*(assets\/[^"]+\.js)"/)
const [,css]=html.match(/href="[./]*(assets\/[^"]+\.css)"/)
const code=(await readFile(root+js,'utf8')).replaceAll('</script','<\\/script')
const style=await readFile(root+css,'utf8')
const front='data:image/webp;base64,'+(await readFile(root+'front.webp')).toString('base64')
html=html.replaceAll(/"\.?\/front\.webp"/g,'"'+front+'"')
const license=await readFile('public/MEDIAPIPE-LICENSE.txt','utf8')+'\n'+await readFile('node_modules/three/LICENSE','utf8')+'\n'+await readFile('node_modules/meshoptimizer/LICENSE.md','utf8')
const notes=await readFile('CREDITS.md','utf8')
html=html.replace(/<script type="module".*?<\/script>/,'').replace(/<link rel="stylesheet".*?>/,()=>'<style>'+style+'</style>')
 .replace('</body>',()=>'<!-- '+(license+'\n'+notes).replaceAll('--','—')+' -->\n<script>globalThis.portalImages='+JSON.stringify(images)+'</script>\n<script type="module">'+code+'</script></body>')
await writeFile('万象之门.html',html)
console.log(Object.keys(images).length,'visual and motion assets embedded;',Buffer.byteLength(html),'bytes')
