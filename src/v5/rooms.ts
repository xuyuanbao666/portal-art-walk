import * as T from 'three'
import {Workshop,type Tick} from './workshop'
import {groves5} from './groves'
import {popBook} from './fold'
import {taxi5,rain5} from './streets'
import {facets5,regatta5} from './constructs'
import {atrium5,florence5,theatre5} from './salons'

export const production={visible:true}
export function enrich(i:number,s:T.Scene):Tick{
 const dimensions=[[7.8,12.2],[6.5,9.1],[4.45,9.1],[10,14],[5.41,11.2],[4.86,8.2],[4.85,8.54],[4.9,9.3],[5.55,11.74],[4.8,12.1],[4.72,12.3],[8.7,11.5]]
 const room=new Workshop(i,s,dimensions[i][0],dimensions[i][1])
 let animate:Tick
 if(i===0)animate=atrium5(room)
 else if([1,2,5,6].includes(i))animate=groves5(room)
 else if(i===3)animate=florence5(room)
 else if(i===4)animate=theatre5(room)
 else if(i===7)animate=facets5(room)
 else if(i===8)animate=regatta5(room)
 else if(i===9)animate=taxi5(room)
 else if(i===10)animate=rain5(room)
 else if(i===11)animate=popBook(room)
 else animate=()=>{}
 let last=NaN
 return(t,cam)=>{
   room.group.visible=production.visible
   if(!production.visible||last===t)return
   last=t;animate(t,cam)
 }
}
