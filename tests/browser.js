const frame = document.getElementById('app')
const list = document.getElementById('results')
const summary = document.getElementById('summary')

function wait(ms = 30) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function until(predicate, label, timeout = 10000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (predicate()) return
    await wait()
  }
  throw new Error(`Tiempo agotado esperando: ${label}`)
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function run(name, fn) {
  return Promise.resolve().then(fn).then(() => {
    const item = document.createElement('li')
    item.className = 'ok'
    item.textContent = `✓ ${name}`
    list.append(item)
    return true
  }).catch(error => {
    const item = document.createElement('li')
    item.className = 'fail'
    item.textContent = `✗ ${name}: ${error.message}`
    list.append(item)
    return false
  })
}

function skip(name, reason) {
  const item = document.createElement('li')
  item.className = 'skip'
  item.textContent = `○ ${name}: omitida porque ${reason}`
  list.append(item)
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('arcos_db', 1)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function addRecord(record) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('incidencias', 'readwrite')
    tx.objectStore('incidencias').add(record)
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
    tx.onabort = () => { db.close(); reject(tx.error || Error('No se pudo guardar el registro de prueba')) }
  })
}

async function clean(card) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['usuarios', 'incidencias'], 'readwrite')
    const rows = tx.objectStore('incidencias')
    const cursor = rows.index('tarjeta').openCursor(card)
    cursor.onsuccess = () => {
      const item = cursor.result
      if (item) { item.delete(); item.continue() }
    }
    tx.objectStore('usuarios').delete(card)
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
    tx.onabort = () => { db.close(); reject(tx.error || Error('No se pudieron limpiar los datos de prueba')) }
  })
}

function previousMonthDate() {
  const date = new Date()
  date.setDate(1)
  date.setMonth(date.getMonth() - 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-15`
}

function monthLabel(date) {
  return new Date(`${date}-01T12:00:00`).toLocaleString('es-MX', { month: 'long', year: 'numeric' })
}

async function main() {
  await until(() => !!frame.contentDocument?.getElementById('registerForm'), 'formulario de registro')
  const w = frame.contentWindow
  const doc = w.document
  const db = await openDatabase()
  db.close()

  const card = String(Date.now())
  const pin = '628419'
  let created = false
  try {
    const passed = await run('registro e inicio de sesión desde la interfaz', async () => {
      doc.getElementById('showRegister').click()
      doc.getElementById('registerTarjeta').value = card
      doc.getElementById('horaEntrada').value = '08:00'
      doc.getElementById('horaSalida').value = '16:00'
      doc.getElementById('registerPin').value = pin
      doc.getElementById('registerForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
      await until(() => doc.getElementById('notice').textContent.includes('Perfil creado'), 'creación del perfil')
      created = true

      doc.getElementById('loginTarjeta').value = card
      doc.getElementById('loginPin').value = pin
      doc.getElementById('loginForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
      await until(() => !doc.getElementById('home').hidden, 'inicio de sesión')
      await until(() => doc.querySelector('#cards article button'), 'tarjetas del mes')
      assert(doc.getElementById('card').textContent.includes(card), 'No se mostró la tarjeta de prueba')
    })

    if (passed) {
      const navigationPassed = await run('alta de permiso económico y navegación muestra solo el mes seleccionado', async () => {
        const initialMonth = doc.getElementById('month').textContent
        const cardPE = Array.from(doc.querySelectorAll('#cards article')).find(article => article.textContent.includes('Económicos'))
        assert(cardPE, 'No apareció la tarjeta de permisos económicos')
        assert(cardPE.textContent.includes('0 de 2') && cardPE.textContent.includes('Año · 0 de 12'), 'Los topes del permiso no se muestran cuando el contador está en cero')
        assert(doc.getElementById('annualList').textContent === 'Sin permisos económicos registrados.', 'El resumen anual no muestra el estado vacío')
        cardPE.querySelector('button').click()
        await until(() => doc.getElementById('modal').open, 'formulario de permiso económico')
        const permitDate = doc.getElementById('date').value
        doc.getElementById('save').click()
        await until(() => !doc.getElementById('modal').open, 'guardado del permiso')
        const updatedPE = Array.from(doc.querySelectorAll('#cards article')).find(article => article.textContent.includes('Económicos'))
        assert(updatedPE.textContent.includes('1 de 2') && updatedPE.textContent.includes('Año · 1 de 12'), 'Los contadores mensual y anual no se actualizaron')
        const annualPermits = doc.querySelectorAll('#annualList article')
        assert(annualPermits.length === 1 && annualPermits[0].textContent === `Permiso económico · ${permitDate}`, 'El resumen anual no muestra la fecha del permiso económico')
        assert(!doc.getElementById('stats'), 'Persistió el resumen anual con los contadores generales')
        assert(doc.getElementById('list').textContent.includes('Permiso económico'), 'El permiso del mes actual no aparece en el historial')

        doc.getElementById('prev').click()
        await until(() => doc.getElementById('month').textContent !== initialMonth, 'navegación al mes anterior')
        assert(!doc.getElementById('list').textContent.includes('Permiso económico'), 'El permiso del mes actual se mostró en el mes anterior')
        assert(doc.getElementById('list').textContent.includes('Sin incidencias'), 'El mes anterior no mostró el estado vacío')
        const previousPE = Array.from(doc.querySelectorAll('#cards article')).find(article => article.textContent.includes('Económicos'))
        const sameYear = previousMonthDate().slice(0, 4) === permitDate.slice(0, 4)
        assert(previousPE?.textContent.includes('0 de 2') && previousPE.textContent.includes(`Año · ${sameYear ? 1 : 0} de 12`), 'El indicador anual de PE no corresponde al año seleccionado')
        assert(doc.getElementById('annualList').textContent.includes(sameYear ? permitDate : 'Sin permisos económicos registrados.'), 'El resumen anual no corresponde al año seleccionado')
        doc.getElementById('today').click()
        await until(() => doc.getElementById('month').textContent === initialMonth, 'regreso al mes actual')
        assert(doc.getElementById('list').textContent.includes('Permiso económico'), 'El permiso no reapareció al volver al mes actual')
      })

      if (navigationPassed) await run('aviso de ingreso separa pendientes del mes actual y de meses anteriores', async () => {
        const profileDB = await openDatabase()
        const profile = await new Promise((resolve, reject) => {
          const request = profileDB.transaction('usuarios').objectStore('usuarios').get(card)
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
        profileDB.close()
        assert(profile, 'No se encontró el perfil temporal')

        const oldDate = previousMonthDate()
        await addRecord({ tarjeta: card, tipo: 'PE', fecha: oldDate, mesAnio: oldDate.slice(0, 7), comprobado: false, turno: {
          jornada: profile.jornada, horaEntrada: profile.horaEntrada, horaSalida: profile.horaSalida
        } })
        doc.getElementById('exit').click()
        doc.getElementById('loginTarjeta').value = card
        doc.getElementById('loginPin').value = pin
        doc.getElementById('loginForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
        await until(() => doc.getElementById('modal').open, 'aviso de pendientes')
        const groups = Array.from(doc.querySelectorAll('#fields h3')).map(item => item.textContent)
        assert(groups.some(text => text.startsWith('Mes actual · 1')), 'Falta el grupo de pendientes del mes actual')
        assert(groups.some(text => text.startsWith('Meses anteriores · 1')), 'Falta el grupo de pendientes anteriores')

        const previousGroup = Array.from(doc.querySelectorAll('.pending-group')).find(section => section.textContent.startsWith('Meses anteriores'))
        previousGroup.querySelector('button').click()
        await until(() => !doc.getElementById('modal').open && doc.getElementById('month').textContent === monthLabel(oldDate.slice(0, 7)), 'selección del pendiente anterior')
        assert(doc.getElementById('filter').value === 'pending', 'El filtro de pendientes no quedó activo')
        assert(doc.getElementById('list').textContent.includes(oldDate), 'No se mostró el pendiente elegido')
      })
      else skip('aviso de ingreso separa pendientes del mes actual y de meses anteriores', 'falló la creación del pendiente actual')

      if (navigationPassed) await run('resumen anual filtra permisos por año y los ordena por fecha', async () => {
        const year = new Date().getFullYear()
        const dates = [`${year}-12-31`, `${year}-01-01`]
        for (const fecha of dates) {
          await addRecord({ tarjeta: card, tipo: 'PE', fecha, mesAnio: fecha.slice(0, 7), comprobado: true })
        }
        const otherYear = `${year - 1}-06-15`
        await addRecord({ tarjeta: card, tipo: 'PE', fecha: otherYear, mesAnio: otherYear.slice(0, 7), comprobado: true })
        const existingDates = Array.from(doc.querySelectorAll('#annualList article'), item => item.textContent)
        const nonPermitDate = [`${year}-06-15`, `${year}-06-16`, `${year}-06-17`].find(date => !existingDates.some(text => text.includes(date)))
        await addRecord({ tarjeta: card, tipo: 'R', fecha: nonPermitDate, mesAnio: `${year}-06`, comprobado: true })
        doc.getElementById('today').click()
        await until(() => doc.querySelectorAll('#annualList article').length >= 3, 'actualización del resumen anual')
        const entries = Array.from(doc.querySelectorAll('#annualList article'), item => item.textContent)
        const actualDates = entries.map(text => text.replace('Permiso económico · ', ''))
        assert(actualDates.every(date => date.startsWith(String(year))), 'El resumen incluye permisos de otro año')
        assert(!doc.getElementById('annualList').textContent.includes(nonPermitDate), 'El resumen incluye incidencias que no son permisos económicos')
        assert(dates.every(date => actualDates.includes(date)), 'Faltan permisos del año seleccionado')
        assert(actualDates.join() === [...actualDates].sort().join(), 'Los permisos no están ordenados por fecha')
      })
      else skip('resumen anual filtra permisos por año y los ordena por fecha', 'falló la creación del permiso')
    }
  } finally {
    if (!doc.getElementById('home').hidden) doc.getElementById('exit').click()
    if (created) await clean(card)
  }

  const passedCount = list.querySelectorAll('.ok').length
  const failedCount = list.querySelectorAll('.fail').length
  const skippedCount = list.querySelectorAll('.skip').length
  summary.textContent = `${passedCount} aprobadas, ${failedCount} fallidas, ${skippedCount} omitidas de ${passedCount + failedCount + skippedCount}.`
}

main().catch(error => {
  summary.textContent = `Ejecución bloqueada: ${error.message}`
})
