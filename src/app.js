
import {iso,types,check,validate,schedule} from './rules.mjs'
import {open,read,write} from './storage.mjs'
import {backup,restore,pinData,verify} from './security.mjs'
const $=id=>document.getElementById(id), val=id=>$(id).value
let user,rows=[],month=iso().slice(0,7),submit,last=Date.now(),timer
function notice(msg){
 $('notice').hidden=false
 $('notice').textContent=msg
 clearTimeout(timer)
 timer=setTimeout(()=>$('notice').hidden=true,5000)
}
function guard(fn){
 return async e=>{
  e?.preventDefault()
  try{await fn(e)}catch(err){
   if($('modal').open)$('error').textContent=err.message
   else notice(err.message)
  }
 }
}
function button(parent,title,fn,style=''){
 const b=document.createElement('button')
 b.type='button';b.textContent=title;b.className=style;b.onclick=guard(fn)
 parent.append(b)
}
function modal(title,html,fn){
 $('title').textContent=title
 $('fields').innerHTML=html
 $('error').textContent=''
 $('save').hidden=!fn
 submit=fn
 $('modal').showModal()
}
$('editor').onsubmit=guard(async()=>{
 if(!submit||$('save').disabled)return
 $('save').disabled=true
 try{
  const action=submit
  await action()
  if(action===submit)$('modal').close()
 }finally{$('save').disabled=false}
})
$('cancel').onclick=()=>$('modal').close()
$('modal').onclose=()=>{
 if(!$('modal').open){$('fields').replaceChildren();submit=null}
}
const pinField='<label>Nuevo PIN de seis dígitos<input type="password" id="newPin" inputmode="numeric" pattern="[0-9]{6}" required></label>'
function auth(create){
 $('registerPanel').hidden=!create
 $('loginPanel').hidden=create
}
$('showRegister').onclick=()=>auth(true)
$('showLogin').onclick=()=>auth(false)
$('registerForm').onsubmit=guard(async()=>{
 const tarjeta=val('registerTarjeta')
 check(/^\d+$/.test(tarjeta),'Tarjeta numérica requerida')
 const profile={tarjeta,...schedule({jornada:val('jornada'),horaEntrada:val('horaEntrada'),horaSalida:val('horaSalida')}),...await pinData(val('registerPin'),tarjeta),fechaCreacion:new Date().toISOString()}
 check(!(await read(tarjeta))[0],'La tarjeta ya existe')
 await write({tarjeta},store=>store.add(profile))
 $('registerForm').reset();auth(false)
 $('loginTarjeta').value=tarjeta
 notice('Perfil creado. Ingresa con tu PIN.')
})
$('loginForm').onsubmit=guard(async()=>{
 const card=val('loginTarjeta'),pin=val('loginPin')
 const [profile]=await read(card)
 check(profile,'Tarjeta o PIN incorrectos')
 await verify(profile,pin)
 $('loginForm').reset()
 if(!profile.salt){
  modal('Actualiza tu PIN',pinField,async()=>{
   const updated={...profile,...await pinData(val('newPin'),card)}
   await write(profile,s=>s.put(updated))
   $('modal').close()
   await enter(updated)
  })
 }else await enter(profile)
})
async function enter(profile){
 user=profile;last=Date.now()
 $('card').textContent='Tarjeta '+profile.tarjeta
 await refresh()
 if(user!==profile)return
 $('authView').hidden=true;$('home').hidden=false
 const currentMonth=iso().slice(0,7)
 const pending=rows.filter(x=>x.tipo!=='R'&&!x.comprobado)
 if(pending.length){
  modal('Pendientes de RH · '+pending.length,'')
  const groups=[
   ['Mes actual',pending.filter(x=>x.mesAnio===currentMonth)],
  ['Meses anteriores',pending.filter(x=>x.mesAnio<currentMonth)],
  ['Meses posteriores',pending.filter(x=>x.mesAnio>currentMonth)]
  ]
  for(const [label,items] of groups){
   if(!items.length)continue
   const section=document.createElement('section'),heading=document.createElement('h3')
   heading.textContent=label+' · '+items.length
   section.className='pending-group';section.append(heading)
   for(const r of items.sort((a,b)=>a.fecha.localeCompare(b.fecha))){
    button(section,r.fecha+' · '+types[r.tipo],()=>{
     month=r.mesAnio;$('filter').value='pending';render();$('modal').close()
    })
   }
   $('fields').append(section)
  }
 }
}
function exit(){
 user=null;rows=[];$('home').hidden=true;$('authView').hidden=false
 $('modal').close();$('fields').replaceChildren()
 for(const id of ['list','cards','card','stats'])$(id).replaceChildren()
 month=iso().slice(0,7);$('filter').value=''
 $('loginForm').reset();$('notice').hidden=true
}
$('exit').onclick=exit
function activity(e){
 if(Date.now()-last>=900000&&(user||$('modal').open)){
  e?.preventDefault();e?.stopImmediatePropagation();exit();notice('Sesión cerrada por inactividad')
 }
 if(e)last=Date.now()
}
for(const event of ['pointerdown','keydown','input','scroll','click'])document.addEventListener(event,activity,true)
document.addEventListener('visibilitychange',()=>activity())
setInterval(()=>activity(),1000)
const snapshot=(list,u)=>list.map(r=>({...r,turno:r.turno||schedule(u)}))
async function refresh(){
 const u=user
 const [profile,data]=await read(u.tarjeta)
 if(u!==user)return
 if(profile.pinHash!==u.pinHash||profile.revision!==u.revision)return exit()
 rows=snapshot(data,u);render()
}
async function change(r,update){
 const u=user
 await write(u,(_,store,data)=>{
  const list=snapshot(data,u)
  if(r.id)check(JSON.stringify(list.find(x=>x.id===r.id))===JSON.stringify(r),'El registro cambió. Actualiza el historial.')
  update(store,list.filter(x=>x.id!==r.id))
 })
 if(user===u)await refresh()
}
function edit(tipo,old){
 const r=old||{tipo,tarjeta:user.tarjeta,fecha:iso(),turno:schedule(user),comprobado:false}
 const date=new Date(month+'-01T12:00')
 date.setMonth(date.getMonth()+1,0)
 let html=`<label>Fecha<input id="date" type="date" value="${r.fecha}" min="${month}-01" max="${iso(date)}" required ${!old&&['PS','R'].includes(tipo)?'readonly':''}></label>`
 if(tipo==='PS')html+=`<label>Tipo<select id="mode"><option value="intermedio">Intermedio</option><option value="final">Al final de jornada</option></select></label>
 <small>${r.turno.jornada} · ${r.turno.horaEntrada} – ${r.turno.horaSalida}</small>
 <label>Salida<input id="out" type="time" required value="${r.horaSalida||''}"></label>
 <label id="backLabel">Regreso<input id="back" type="time" value="${r.horaRegreso||''}"></label>`
 modal((old?'Editar · ':'Registrar · ')+types[tipo],html,async()=>{
  const record={...r,fecha:val('date')}
  if(tipo==='PS')Object.assign(record,{subtipo:val('mode'),horaSalida:val('out'),horaRegreso:val('mode')==='final'?'':val('back')})
  await change(r,(store,list)=>store.put(validate(record,list)))
  notice('Registro guardado')
 })
 if(tipo==='PS'){
  $('mode').value=r.subtipo||'intermedio'
  $('mode').onchange=()=>{
   $('backLabel').hidden=val('mode')==='final'
   $('back').required=!$('backLabel').hidden
  }
  $('mode').onchange()
 }
}
function total(list,t){
 return list.filter(x=>x.tipo===t).reduce((n,x)=>n+(t==='PS'?x.horasCalculadas:1),0)
}
function render(){
 const current=month===iso().slice(0,7),year=month.slice(0,4)
 const annual=rows.filter(x=>x.fecha.startsWith(year)),monthly=annual.filter(x=>x.mesAnio===month)
 $('month').textContent=new Date(month+'-01T12:00').toLocaleString('es-MX',{month:'long',year:'numeric'})
 $('annual').textContent='Resumen anual · '+year
 $('stats').textContent=Object.entries(types).map(([t,name])=>name+' · '+total(annual,t)+(t==='PS'?' h':t==='PE'?' de 12':'')).join('   |   ')
 const annualPermits=$('annualPermits')
 annualPermits.replaceChildren()
 const permits=annual.filter(x=>x.tipo==='PE').sort((a,b)=>a.fecha.localeCompare(b.fecha))
 if(permits.length){
  for(const permit of permits){
   const item=document.createElement('li')
   item.textContent=new Date(permit.fecha+'T12:00').toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})
   annualPermits.append(item)
  }
 }else{
  const item=document.createElement('li')
  item.textContent='Sin permisos económicos registrados este año.'
  annualPermits.append(item)
 }
 $('cards').replaceChildren()
 for(const [t,label,max] of [['R','Retardos',5],['PS','Pases',6],['PE','Económicos',2],['A','Ausencias',0]]){
  const card=document.createElement('article'),count=total(monthly,t)
  card.innerHTML=`<span>${label}</span><b>${count}${max?' de '+max:''}${t==='PS'?' h':''}</b>`
  if(max)card.innerHTML+=`<progress value="${count}" max="${max}" aria-label="${label}"></progress>`
  if(t==='PS'&&current)card.innerHTML+=`<small>Hoy · ${total(monthly.filter(x=>x.fecha===iso()),t)} / 2 h</small>`
  if(t==='PE')card.innerHTML+=`<small>Año · ${total(annual,t)} de 12</small>`
  if(current)button(card,'+ Registrar',async()=>{
   if(t!=='R')return edit(t)
   const r={tipo:t,tarjeta:user.tarjeta,turno:schedule(user),fecha:iso(),comprobado:false}
   await change(r,(s,list)=>s.add(validate(r,list)))
  })
  $('cards').append(card)
 }
 const list=$('list'),filter=val('filter')
 list.replaceChildren()
 for(const r of monthly.sort((a,b)=>Number(val('order'))*(a.fecha.localeCompare(b.fecha)||a.id-b.id))){
  if(filter&&(filter==='pending'?r.tipo==='R'||r.comprobado:r.tipo!==filter))continue
  const article=document.createElement('article')
  article.textContent=types[r.tipo]+' · '+r.fecha+(r.tipo==='PS'?` · ${r.horaSalida} – ${r.horaRegreso||r.turno.horaSalida} · ${r.horasCalculadas} h`:'')
  const actions=document.createElement('div');actions.className='actions'
  if(r.tipo!=='R')button(actions,r.comprobado?'✓ Comprobado':'Pendiente de RH',()=>change(r,s=>s.put({...r,comprobado:!r.comprobado})),r.comprobado?'':'pending')
  if(current)button(actions,'Editar',()=>edit(r.tipo,r))
  button(actions,'Eliminar',async()=>{
   if(confirm('¿Eliminar '+types[r.tipo]+' del '+r.fecha+'?'))await change(r,s=>s.delete(r.id))
  },'danger')
  article.append(actions);list.append(article)
 }
 if(!list.children.length)list.textContent='Sin incidencias para esta selección.'
}
for(const [t,name] of Object.entries(types))$('filter').add(new Option(name,t))
$('filter').onchange=$('order').onchange=render
for(const [id,n] of [['prev',-1],['next',1],['today',0]])$(id).onclick=guard(()=>{
 const date=new Date(month+'-01T12:00')
 date.setMonth(date.getMonth()+n)
 month=iso(n?date:new Date()).slice(0,7)
 return refresh()
})
async function update(u,patch,replacement){
 check(u===user,'Sesión vencida')
 const updated={...u,...patch,revision:crypto.randomUUID()}
 await write(u,(profiles,store,data)=>{
  profiles.put(updated)
  if(replacement){
   for(const r of data)store.delete(r.id)
   for(const r of replacement)store.add(r)
  }else for(const r of snapshot(data,u))store.put(r)
 })
 if(user===u){user=updated;await refresh();notice('Cambios guardados')}
}
$('settings').onclick=()=>{
 const u=user
 modal('Ajustes','<small>ARCO 2.0.2 · Datos locales en este navegador</small>')
 const menu=(name,fn)=>button($('fields'),name,fn)
 menu('Jornada y horario',()=>{
  modal('Solo para registros nuevos',`<label>Jornada<select id="shift">${$('jornada').innerHTML}</select></label><label>Entrada<input type="time" id="start" value="${u.horaEntrada}" required></label><label>Salida<input type="time" id="end" value="${u.horaSalida}" required></label>`,()=>update(u,schedule({jornada:val('shift'),horaEntrada:val('start'),horaSalida:val('end')})))
  $('shift').value=u.jornada
 })
 menu('Cambiar PIN',()=>modal('Cambiar PIN','<label>PIN actual<input type="password" id="old" required></label>'+pinField,async()=>{
  await verify(u,val('old'));await update(u,await pinData(val('newPin'),u.tarjeta))
 }))
 const password='<label>Contraseña de respaldo<input type="password" id="pass" minlength="10" required></label><small>Mínimo 10 caracteres. Si la pierdes, no se puede recuperar.</small>'
 menu('Exportar respaldo',()=>modal('Exportar respaldo',password+'<label>Repetir contraseña<input id="repeat" type="password" required></label>',async()=>{
  check(val('pass')===val('repeat'),'Las contraseñas no coinciden')
  await refresh()
  check(u===user,'Sesión vencida')
  const data=await backup(u,rows,val('pass'))
  check(u===user,'Sesión vencida')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
  link.download='ARCO-'+iso()+'.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  localStorage.setItem('backup-'+u.tarjeta,iso())
 }))
 menu('Restaurar respaldo',()=>modal('Restaurar respaldo','<label>Archivo de esta tarjeta<input type="file" id="file" accept=".json" required></label>'+password,async()=>{
  let result
  try{result=await restore(await $('file').files[0].text(),val('pass'),u)}
  catch{throw Error('Comprueba el archivo, la tarjeta y la contraseña. No se modificaron datos.')}
  if(confirm(`¿Reemplazar TODO el historial y horario de la tarjeta ${u.tarjeta} por ${result.rows.length} registros? Conserva antes una copia actual.`))await update(u,result.profile,result.rows)
 }))
 $('fields').append('Última exportación · '+(localStorage.getItem('backup-'+u.tarjeta)||'Ninguna'))
}
try{
 await open()
 if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('controllerchange',()=>notice('Actualización disponible. Recarga cuando termines.'))
  navigator.serviceWorker.register('./sw.js').catch(()=>notice('Modo sin conexión no disponible'))
 }
}catch{notice('No se pudo abrir IndexedDB. Comprueba el almacenamiento local.')}
