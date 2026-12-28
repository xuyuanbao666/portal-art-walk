import {build,transform} from 'esbuild'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {dirname,join} from 'node:path'
export async function assemble(out='dist/index.html'){
 const stamp=createHash('sha256')
 for(const dir of ['walk','public/walk/players','public/walk/rooms']){
   for(const key of (await readdir(dir)).sort()){
      if(/\.(js|webp|bin)$/.test(key))stamp.update(key).update(await readFile(join(dir,key)))
   }
 }
 const WALK_VERSION=JSON.stringify('?v='+stamp.digest('hex').slice(0,12))
 const sheets=await Promise.all(Array.from({length:12},async(_,i)=>'data:image/webp;base64,'+(await readFile('walk/media/base'+i+'.webp')).toString('base64')))
 const icon='data:image/svg+xml;base64,'+(await readFile('public/iris.svg')).toString('base64')
 const css=await transform(await readFile('walk/screen.css','utf8'),{loader:'css',minify:true,charset:'utf8'})
 const js=await build({entryPoints:['walk/start.js'],platform:'browser',bundle:true,target:'es2017',format:'iife',legalComments:'none',write:false,charset:'utf8',minify:true,define:{INLINE_PANELS:JSON.stringify(sheets),WALK_VERSION}})
 const source=await readFile('walk/page.html','utf8')
 const payload=source.replaceAll('@@ICON@@',icon).replace('@@STYLE@@',()=>css.code).replace('@@BOOT@@',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'))
 await build({entryPoints:['walk/backend.js'],platform:'browser',bundle:true,target:'es2018',format:'esm',legalComments:'none',outfile:join(dirname(out),'walk/core.js'),charset:'utf8',minify:true,define:{WALK_VERSION}})
 await writeFile(out,payload)
 console.log('Walk shell',Buffer.byteLength(payload),'bytes, gzip',gzipSync(payload,{level:9}).length,'bytes.')
}
if(process.argv.includes('--lab')){await mkdir('screenshots/lab',{recursive:true});await assemble('screenshots/lab/index.html')}
