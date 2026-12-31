import {schedule,check,types,time,validDate} from './rules.mjs'
const bytes=new TextEncoder(), random=n=>crypto.getRandomValues(new Uint8Array(n))
const encode=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('')
const decode=s=>new Uint8Array(s.match(/../g).map(v=>parseInt(v,16)))
async function derive(secret,salt){
 const base=await crypto.subtle.importKey('raw',bytes.encode(secret),'PBKDF2',false,['deriveBits'])
 return crypto.subtle.deriveBits({name:'PBKDF2',salt:decode(salt),iterations:600000,hash:'SHA-256'},base,256)
}
export async function pinData(pin,card,salt=encode(random(16))){
 check(/^\d{6}$/.test(pin)&&pin!==card,'Usa seis dígitos distintos de tu número de tarjeta')
 return {salt,pinHash:encode(await derive(pin,salt))}
}
export async function verify(u,pin){
 const hash=u.salt?encode(await derive(pin,u.salt)):encode(await crypto.subtle.digest('SHA-256',bytes.encode(pin)))
 check(hash===u.pinHash,'Tarjeta o PIN incorrectos')
}
async function key(pass,salt){
 check(pass.length>=10,'Usa una contraseña de al menos 10 caracteres')
 return crypto.subtle.importKey('raw',await derive(pass,salt),'AES-GCM',false,['encrypt','decrypt'])
}
export async function backup(user,rows,pass){
 const salt=encode(random(16)),iv=random(12)
 const data={tarjeta:user.tarjeta,...schedule(user),rows}
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pass,salt),bytes.encode(JSON.stringify(data)))
 return JSON.stringify({version:1,salt,iv:encode(iv),cipher:encode(cipher)})
}
export async function restore(text,pass,user){
 const {version,salt,iv,cipher}=JSON.parse(text)
 check(version===1&&/^[a-f0-9]{32}$/.test(salt)&&/^[a-f0-9]{24}$/.test(iv)&&/^([a-f0-9]{2})+$/.test(cipher),'Formato inválido')
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},await key(pass,salt),decode(cipher))
 const data=JSON.parse(new TextDecoder().decode(raw))
 check(data.tarjeta===user.tarjeta&&Array.isArray(data.rows),'Tarjeta incorrecta')
 const rows=data.rows.map(x=>{
   check(x.tarjeta===user.tarjeta&&Object.hasOwn(types,x.tipo)&&validDate(x.fecha)&&x.mesAnio===x.fecha.slice(0,7)&&typeof x.comprobado==='boolean','Registro inválido')
   const r={tarjeta:user.tarjeta,tipo:x.tipo,fecha:x.fecha,mesAnio:x.mesAnio,comprobado:x.comprobado,turno:schedule(x.turno)}
   if(x.tipo==='PS'){
     check(['intermedio','final'].includes(x.subtipo)&&[.5,1,1.5,2].includes(x.horasCalculadas),'Pase inválido')
     time(x.horaSalida)
     if(x.subtipo==='intermedio')time(x.horaRegreso)
     Object.assign(r,{horaSalida:x.horaSalida,horaRegreso:x.subtipo==='final'?'':x.horaRegreso,subtipo:x.subtipo,horasCalculadas:x.horasCalculadas})
   }
   return r
 })
 return {profile:schedule(data),rows}
}
