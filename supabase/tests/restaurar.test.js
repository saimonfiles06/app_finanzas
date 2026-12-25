// @vitest-environment node
//
// Ida y vuelta: exporta la cuenta de un usuario, la restaura en otra vacía
// (sobre PostgreSQL en memoria) y comprueba que coinciden.
import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { PGlite } from '@electric-sql/pglite'

vi.mock('../../src/lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { supabase } from '../../src/lib/supabase'
import {
  generarCsv,
  obtenerFilasCopia,
} from '../../src/services/copiaSeguridadService'
import { interpretarCopia } from '../../src/services/restaurarCopiaService'

let db

const PREPARACION = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('app.uid', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on functions to anon, authenticated, service_role;
`

async function como(uid) {
  await db.exec('reset role')
  await db.query("select set_config('app.uid', $1, false)", [uid])
  await db.exec('set role authenticated')
}

async function nuevoUsuario() {
  await db.exec('reset role')
  const { rows } = await db.query(
    'insert into auth.users default values returning id'
  )
  await como(rows[0].id)
  return rows[0].id
}

async function id(sql, params) {
  const { rows } = await db.query(sql, params)
  return rows[0].id
}

const restaurar = (datos) =>
  db.query('select public.restaurar_copia($1::jsonb)', [JSON.stringify(datos)])

// El cliente de Supabase que usa la exportación, apuntando a la base de prueba.
function conectarExportacion() {
  supabase.from.mockImplementation((tabla) => {
    let campos
    let filtro
    const cadena = {
      select: (c) => ((campos = c), cadena),
      eq: (columna, valor) => (
        (filtro = `where ${columna} = '${valor}'`), cadena
      ),
      order: () => cadena,
      range: async (desde, hasta) => {
        const { rows } = await db.query(
          `select ${campos} from public.${tabla} ${filtro || ''}
           order by id offset ${desde} limit ${hasta - desde + 1}`
        )
        // Supabase devuelve las fechas como texto.
        const data = rows.map((fila) =>
          Object.fromEntries(
            Object.entries(fila).map(([k, v]) => [
              k,
              v instanceof Date ? v.toISOString().slice(0, 10) : v,
            ])
          )
        )
        return { data, error: null }
      },
    }
    return cadena
  })
}

// Quita los ids, que cambian al restaurar, para poder comparar.
const sinIds = (filas) =>
  filas
    .map((fila) =>
      JSON.stringify(
        Object.entries(fila).filter(([k]) => k !== 'id' && !k.endsWith('_id'))
      )
    )
    .sort()

async function saldos() {
  const { rows } = await db.query(
    'select nombre, saldo_actual from public.v_saldos_bancos order by 1, 2'
  )
  return rows
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(PREPARACION)

  const carpeta = new URL('../migrations/', import.meta.url)
  for (const archivo of readdirSync(carpeta).sort()) {
    await db.exec(readFileSync(new URL(archivo, carpeta), 'utf8'))
  }
  conectarExportacion()
}, 60_000)

afterAll(async () => {
  await db.close()
})

// Una cuenta con los casos delicados.
async function cuentaCompleta() {
  await nuevoUsuario()
  const banco = (nombre, saldo) =>
    id(
      `insert into public.bancos (nombre, saldo_inicial, fecha_inicial)
       values ($1, $2, '2026-01-01') returning id`,
      [nombre, saldo]
    )
  const categoria = (nombre, tipo) =>
    id(
      'insert into public.categorias (nombre, tipo) values ($1, $2) returning id',
      [nombre, tipo]
    )
  const registro = (b, c, tipo, importe) =>
    db.query(
      `insert into public.registros
         (banco_id, categoria_id, tipo, importe, fecha, descripcion)
       values ($1, $2, $3, $4, '2026-02-01', '=Nota; "con" comillas')`,
      [b, c, tipo, importe]
    )

  // Dos bancos con el mismo nombre.
  const a = await banco('Caja', 0)
  const b = await banco('Caja', 100)
  const rojo = await banco('Descubierto', 50)
  const viejo = await banco('Antiguo', 0)
  const sueldo = await categoria('Nómina', 'ingreso')
  const comida = await categoria('Comida', 'gasto')

  await registro(a, sueldo, 'ingreso', 500)
  await db.query("select public.ejecutar_traspaso($1, $2, 300, '2026-02-02')", [a, b])
  await registro(b, comida, 'gasto', 350.5)
  await registro(rojo, comida, 'gasto', 20)
  await db.query("select public.ajustar_saldo($1, -15, '2026-03-01')", [rojo])
  await registro(viejo, sueldo, 'ingreso', 10)
  await registro(viejo, comida, 'gasto', 10)
  await db.query('select public.archivar_banco($1)', [viejo])
  // Ya no permite gastos, pero conserva los anteriores.
  await db.query('update public.bancos set permite_gastos = false where id = $1', [rojo])

  const viaje = await id(
    `insert into public.objetivos (nombre, cantidad_objetivo, fecha_objetivo)
     values ('Viaje', 1000, '2027-06-01') returning id`
  )
  await db.query(
    'update public.objetivos set cantidad_objetivo = 900, configurado = true where es_fondo_emergencia'
  )
  await db.query(
    `insert into public.aportaciones_objetivos (objetivo_id, banco_id, importe, fecha)
     values ($1, $2, 25, '2026-03-02')`,
    [viaje, a]
  )
  await db.query(
    "insert into public.inversiones (banco_id, importe, fecha) values ($1, 30, '2026-03-03')",
    [a]
  )
  await db.query(
    "insert into public.presupuestos (categoria_id, limite, periodo) values ($1, 200, 'mensual')",
    [comida]
  )
}

async function exportar() {
  return interpretarCopia(generarCsv(await obtenerFilasCopia()))
}

describe('restaurar_copia', () => {
  it('reproduce los datos y los saldos en una cuenta vacía', async () => {
    await cuentaCompleta()
    const filas = await obtenerFilasCopia()
    const originales = await saldos()
    const datos = await exportar()

    await nuevoUsuario()
    await restaurar(datos)

    expect(await saldos()).toEqual(originales)
    expect(sinIds(await obtenerFilasCopia())).toEqual(sinIds(filas))
  })

  it('no restaura sobre una cuenta con datos', async () => {
    await cuentaCompleta()
    const datos = await exportar()

    await expect(restaurar(datos)).rejects.toThrow(/cuenta sin datos/)
  })

  it('no guarda nada si la copia deja una cuenta en negativo', async () => {
    await cuentaCompleta()
    const datos = await exportar()
    datos.registros.find((r) => r.tipo === 'gasto').importe = 99999

    await nuevoUsuario()

    await expect(restaurar(datos)).rejects.toThrow(/saldo negativo/)
    expect(await saldos()).toEqual([])
  })

  it('no está disponible sin iniciar sesión', async () => {
    await db.exec('reset role')
    await db.exec('set role anon')

    await expect(restaurar({})).rejects.toThrow(/permission denied/)
  })
})