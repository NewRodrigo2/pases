import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { shifts, schedule, validDate, interval, validate } from '../src/rules.mjs'
import { backup, restore, pinData, verify } from '../src/security.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dayShift = schedule({ jornada: 'Lunes a Viernes', horaEntrada: '08:00', horaSalida: '16:00' })
const row = (overrides = {}) => ({
  tarjeta: '123456',
  tipo: 'PE',
  fecha: '2026-12-14',
  mesAnio: '2026-12',
  comprobado: false,
  turno: dayShift,
  ...overrides
})

test('las jornadas corresponden a los días acordados', () => {
  assert.deepEqual(shifts['Nocturno A'], [1, 3, 5])
  assert.deepEqual(shifts['Nocturno B'], [2, 4, 6])
  assert.deepEqual(shifts['Fin de Semana'], [0, 6])
})

test('validDate rechaza fechas imposibles y acepta fechas reales', () => {
  assert.equal(validDate('2026-02-28'), true)
  assert.equal(validDate('2026-02-30'), false)
  assert.equal(validDate('14-12-2026'), false)
})

test('schedule rechaza una jornada desconocida y horarios iguales', () => {
  assert.throws(() => schedule({ jornada: 'Inventada', horaEntrada: '08:00', horaSalida: '16:00' }))
  assert.throws(() => schedule({ jornada: 'Lunes a Viernes', horaEntrada: '08:00', horaSalida: '08:00' }))
})

test('Nocturno B acepta martes, jueves y sábado, y rechaza miércoles', () => {
  const turno = schedule({ jornada: 'Nocturno B', horaEntrada: '08:00', horaSalida: '16:00' })
  for (const fecha of ['2026-12-15', '2026-12-17', '2026-12-19']) {
    assert.doesNotThrow(() => validate(row({ tipo: 'A', fecha, mesAnio: fecha.slice(0, 7), turno }), [], fecha))
  }
  assert.throws(() => validate(row({ tipo: 'A', fecha: '2026-12-16', turno }), [], '2026-12-16'), /Día fuera de jornada/)
})

test('solo se aceptan registros del mes actual', () => {
  assert.throws(() => validate(row({ fecha: '2026-11-30', mesAnio: '2026-11' }), [], '2026-12-14'), /mes actual/)
})

test('se permiten hasta cinco retardos por mes', () => {
  const others = Array.from({ length: 5 }, (_, i) => row({ tipo: 'R', fecha: `2026-12-${String(i + 1).padStart(2, '0')}` }))
  assert.throws(() => validate(row({ tipo: 'R' }), others, '2026-12-14'), /Máximo 5 retardos/)
})

test('se permiten hasta dos permisos económicos al mes', () => {
  const others = [row({ fecha: '2026-12-01' }), row({ fecha: '2026-12-02' })]
  assert.throws(() => validate(row(), others, '2026-12-14'), /Máximo 2 permisos/)
})

test('se permiten hasta doce permisos económicos al año', () => {
  const others = Array.from({ length: 12 }, (_, i) => {
    const month = String(i + 1).padStart(2, '0')
    return row({ fecha: `2026-${month}-01`, mesAnio: `2026-${month}` })
  })
  assert.throws(() => validate(row(), others, '2026-12-14'), /Máximo 2 permisos al mes y 12 al año/)
})

test('PE y ausencia no pueden coincidir en una fecha', () => {
  assert.throws(() => validate(row({ tipo: 'A' }), [row()], '2026-12-14'), /Ya existe una ausencia o permiso/)
  assert.throws(() => validate(row(), [row({ tipo: 'A' })], '2026-12-14'), /Ya existe una ausencia o permiso/)
})

test('un pase intermedio redondea hacia arriba a media hora', () => {
  const pass = { ...row({ tipo: 'PS', subtipo: 'intermedio', horaSalida: '09:00', horaRegreso: '09:31' }) }
  validate(pass, [], '2026-12-14')
  assert.equal(pass.horasCalculadas, 1)
})

test('un pase rechaza un regreso anterior o una duración mayor a dos horas', () => {
  assert.throws(() => interval(row({ tipo: 'PS', subtipo: 'intermedio', horaSalida: '10:00', horaRegreso: '09:30' })), /Regreso fuera/)
  assert.throws(() => interval(row({ tipo: 'PS', subtipo: 'intermedio', horaSalida: '09:00', horaRegreso: '11:01' })), /supera las 2 horas/)
})

test('un pase de turno nocturno valida el día de inicio del turno', () => {
  const turno = schedule({ jornada: 'Nocturno A', horaEntrada: '22:00', horaSalida: '06:00' })
  const pass = row({ tipo: 'PS', fecha: '2026-12-15', mesAnio: '2026-12', turno, subtipo: 'intermedio', horaSalida: '02:00', horaRegreso: '03:00' })
  assert.equal(interval(pass)[1] - interval(pass)[0], 60)
})

test('los pases no pueden rebasar dos horas por día ni seis por mes', () => {
  const pass = row({ tipo: 'PS', subtipo: 'intermedio', horaSalida: '13:00', horaRegreso: '13:30' })
  const existing = (fecha, horaSalida, horaRegreso, horasCalculadas) => row({
    tipo: 'PS', subtipo: 'intermedio', fecha, horaSalida, horaRegreso, horasCalculadas
  })
  const daily = [existing(pass.fecha, '09:00', '10:30', 1.5), existing(pass.fecha, '11:00', '11:30', 0.5)]
  assert.throws(() => validate({ ...pass }, daily, '2026-12-14'), /Máximo 2 h diarias/)
  const monthly = Array.from({ length: 12 }, (_, i) => existing(`2026-12-${String(i + 1).padStart(2, '0')}`, '09:00', '09:30', 0.5))
  assert.throws(() => validate({ ...pass }, monthly, '2026-12-14'), /Máximo 2 h diarias y 6 h mensuales/)
})

test('el PIN se guarda con hash y se verifica', async () => {
  const saved = await pinData('628419', '123456')
  await assert.doesNotReject(verify(saved, '628419'))
  await assert.rejects(verify(saved, '111111'), /incorrectos/)
  await assert.rejects(pinData('123456', '123456'), /distintos/)
})

test('el respaldo cifrado se restaura para la misma tarjeta', async () => {
  const user = { tarjeta: '123456', ...dayShift }
  const records = [row()]
  const text = await backup(user, records, 'contraseña-de-prueba')
  const result = await restore(text, 'contraseña-de-prueba', user)
  assert.deepEqual(result.profile, dayShift)
  assert.deepEqual(result.rows, records)
  await assert.rejects(restore(text, 'contraseña-incorrecta', user))
})

test('los iconos declarados existen y corresponden a las dimensiones del manifiesto', () => {
  const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.webmanifest'), 'utf8'))
  const serviceWorker = readFileSync(resolve(root, 'sw.js'), 'utf8')
  const html = readFileSync(resolve(root, 'index.html'), 'utf8')
  const assetsMatch = serviceWorker.match(/const assets=\[(.*?)\]/s)
  assert.ok(assetsMatch, 'No se encontró la lista de recursos de caché')
  const assets = Array.from(assetsMatch[1].matchAll(/'([^']+)'/g), match => match[1])
  for (const asset of assets) assert.ok(existsSync(resolve(root, asset)), `Falta el recurso de caché ${asset}`)
  for (const icon of manifest.icons) {
    const image = readFileSync(resolve(root, icon.src))
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${icon.src} debe ser PNG`)
    assert.equal(`${image.readUInt32BE(16)}x${image.readUInt32BE(20)}`, icon.sizes, `${icon.src} tiene dimensiones incorrectas`)
    assert.ok(serviceWorker.includes(`'${icon.src}'`), `${icon.src} debe estar en la caché de instalación`)
  }
  assert.ok(html.includes('assets/icons/icon-192.png'), 'index.html debe usar icon-192.png como icono de página')
})
