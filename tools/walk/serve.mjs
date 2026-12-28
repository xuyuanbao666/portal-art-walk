import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {assemble} from './assemble.mjs'
import {mkdir} from 'node:fs/promises'
const prefix='/portal-art-walk/'
const types={'.bin':'application/octet-stream','.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.mp4':'video/mp4'}
await mkdir('screenshots/lab',{recursive:true});await assemble('screenshots/lab/index.html')
createServer(async(req,res)=>{
 try{
   const url=new URL(req.url,'http://localhost')
   if(!url.pathname.startsWith(prefix))return res.writeHead(404).end()
   let path=decodeURIComponent(url.pathname.slice(prefix.length))
   if(path.split('/').some(p=>p==='..'||p.includes('\\')||p.includes(':')))throw Error('path')
   if(path.endsWith('/')||!path)path+='index.html'
   const file=['index.html','walk/core.js'].includes(path)?'screenshots/lab/'+path:path.startsWith('walk/')?'public/'+path:'dist/'+path
   const info=await stat(file)
   if(!info.isFile())throw Error('no file')
   res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream')
   res.setHeader('Cache-Control','no-cache')
   res.setHeader('Content-Length',info.size)
   createReadStream(file).pipe(res)
 }catch{res.writeHead(404).end()}
}).listen(5268,'127.0.0.1',()=>console.log('Walk lab ready'))
