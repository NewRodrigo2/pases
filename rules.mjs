const JORNADA_DIAS = {
  "Lunes a Viernes": [1, 2, 3, 4, 5],
  "Fin de Semana": [0, 6],
  "Nocturno A": [1, 3, 5],
  "Nocturno B": [2, 4, 6]
};
export const shifts=JORNADA_DIAS
export const types={R:'Retardo',PS:'Pase de salida',PE:'Permiso económico',A:'Ausencia'}
export function check(ok,msg){if(!ok)throw Error(msg)}
export function iso(d=new Date()){return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
export function validDate(d){return /^\d{4}-\d\d-\d\d$/.test(d)&&iso(new Date(d+'T12:00'))===d}
export function time(t){
 check(/^([01]\d|2[0-3]):[0-5]\d$/.test(t),'Hora inválida')
 return Number(t.slice(0,2))*60+Number(t.slice(3))
}
export function schedule({jornada,horaEntrada,horaSalida}){
 check(Object.hasOwn(shifts,jornada)&&time(horaEntrada)!==time(horaSalida),'Revisa tu jornada y horario')
 return {jornada,horaEntrada,horaSalida}
}
export function interval(r){
 const s=schedule(r.turno), start=time(s.horaEntrada), end=time(s.horaSalida)
 const exit=time(r.horaSalida), night=end<start
 const day=new Date(r.fecha+'T12:00').getDay()
 const previous=night&&exit<end
 const finish=end+(night&&!previous?1440:0)
 check(shifts[s.jornada].includes((day+7-Number(previous))%7)&&exit>=(previous?0:start)&&exit<finish,'Salida fuera de jornada')
 let back=finish
 if(r.subtipo==='intermedio'){
   back=time(r.horaRegreso)
   if(back<exit&&finish>=1440)back+=1440
 }
 check(back>exit&&back<=finish,'Regreso fuera de jornada o anterior a la salida')
 check(back-exit<=120,'El pase supera las 2 horas')
 const a=Date.parse(r.fecha)/60000+exit
 return [a,a+back-exit]
}
export function validate(r,others,today=iso()){
 const month=today.slice(0,7)
 check(validDate(r.fecha)&&r.fecha.startsWith(month),'Solo puedes registrar en el mes actual')
 r.mesAnio=month
 const same=others.filter(x=>x.tipo===r.tipo)
 const monthly=same.filter(x=>x.mesAnio===month)
 const daily=monthly.filter(x=>x.fecha===r.fecha)
 if(r.tipo==='R')check(monthly.length<5,'Máximo 5 retardos por mes')
 else if(r.tipo==='PS'){
   const [a,b]=interval(r)
   r.horasCalculadas=Math.ceil((b-a)/30)/2
   for(const x of same){
     const c=Date.parse(x.fecha)/60000+time(x.horaSalida)
     const end=x.subtipo==='final'?x.turno.horaSalida:x.horaRegreso
     const d=c+(time(end)-time(x.horaSalida)+1440)%1440
     check(b<=c||a>=d,'El pase coincide con otro registrado')
   }
   const total=list=>list.reduce((n,x)=>n+Number(x.horasCalculadas),r.horasCalculadas)
   check(total(daily)<=2&&total(monthly)<=6,'Máximo 2 h diarias y 6 h mensuales')
 }else{
   check(!others.some(x=>['PE','A'].includes(x.tipo)&&x.fecha===r.fecha),'Ya existe una ausencia o permiso ese día')
   if(r.tipo==='PE')check(monthly.length<2&&same.filter(x=>x.fecha.slice(0,4)===month.slice(0,4)).length<12,'Máximo 2 permisos al mes y 12 al año')
   else check(shifts[r.turno.jornada].includes(new Date(r.fecha+'T12:00').getDay()),'Día fuera de jornada')
 }
 return r
}
