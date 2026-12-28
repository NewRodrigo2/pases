"use strict";

const DB_NAME = "arcos_db";
const DB_VERSION = 1;
let db;

async function connect() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("usuarios")) {
        database.createObjectStore("usuarios", { keyPath: "tarjeta" });
      }
      if (!database.objectStoreNames.contains("incidencias")) {
        const store = database.createObjectStore("incidencias", { keyPath: "id", autoIncrement: true });
        store.createIndex("tarjeta", "tarjeta", { unique: false });
        store.createIndex("tipo", "tipo", { unique: false });
        store.createIndex("mesAnio", "mesAnio", { unique: false });
        store.createIndex("comprobado", "comprobado", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction(storeNames, mode = "readonly") {
  return db.transaction(storeNames, mode);
}

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function open(){db=await connect()}
export async function read(card){
 const tx=transaction(['usuarios','incidencias'])
 return Promise.all([requestValue(tx.objectStore('usuarios').get(card)),requestValue(tx.objectStore('incidencias').index('tarjeta').getAll(card))])
}
// Serialize validation and writes, including simultaneous tabs.
export function write(user,change){
 return new Promise((resolve,reject)=>{
 const tx=transaction(['usuarios','incidencias'],'readwrite')
 const users=tx.objectStore('usuarios'), rows=tx.objectStore('incidencias')
 const profile=users.get(user.tarjeta), records=rows.index('tarjeta').getAll(user.tarjeta)
 tx.oncomplete=()=>resolve()
 tx.onabort=()=>reject(tx.error||Error('No se guardaron los cambios'))
 records.onsuccess=()=>{
   try{
     if(profile.result?.pinHash!==user.pinHash||profile.result?.revision!==user.revision)throw Error('El perfil cambió. Vuelve a entrar.')
     change(users,rows,records.result)
   }catch(e){reject(e);tx.abort()}
 }
 })
}
