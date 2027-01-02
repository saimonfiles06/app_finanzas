// @vitest-environment node
//
// Aplica las migraciones sobre una base PostgreSQL en memoria (PGlite) y
// comprueba las reglas de negocio y de seguridad del backend.
import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'

const CARPETA_MIGRACIONES = new URL('../migrations/', import.meta.url)

let db

// Simula lo mínimo de Supabase: roles, esquema auth y auth.uid().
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
    create function auth.jwt() returns jsonb language sql stable as $$
    select jsonb_build_object(
      'aal', coalesce(nullif(current_setting('app.aal', true), ''), 'aal2')
    )
  $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on functions to anon, authenticated, service_role;
`

async function nuevoUsuario() {
    await db.exec('reset role')
    const { rows } = await db.query(
        'insert into auth.users default values returning id'
    )
    return rows[0].id
}

// Las siguientes consultas se ejecutan como ese usuario autenticado.
async function como(uid) {
    await db.exec('reset role')
    await db.query("select set_config('app.uid', $1, false)", [uid])
    // Por defecto la sesión ha pasado el segundo factor (aal2).
    await db.query("select set_config('app.aal', '', false)")
    await db.exec('set role authenticated')
}

// Igual que como(), pero con una sesión que solo ha puesto la contraseña (aal1).
async function comoSinSegundoFactor(uid) {
    await como(uid)
    await db.query("select set_config('app.aal', 'aal1', false)")
}

async function comoAnonimo() {
    await db.exec('reset role')
    await db.query("select set_config('app.uid', '', false)")
    await db.exec('set role anon')
}

async function una(sql, params) {
    const { rows } = await db.query(sql, params)
    return rows[0]
}

// Crea un usuario con un banco (saldo inicial dado) y una categoría de cada tipo.
async function escenario(saldoInicial = 100) {
    const uid = await nuevoUsuario()
    await como(uid)
    const banco = await una(
        `insert into public.bancos (nombre, saldo_inicial, fecha_inicial)
     values ('Banco', $1, '2026-01-01') returning id`,
        [saldoInicial]
    )
    const ingreso = await una(
        `insert into public.categorias (nombre, tipo) values ('Nómina', 'ingreso') returning id`
    )
    const gasto = await una(
        `insert into public.categorias (nombre, tipo) values ('Comida', 'gasto') returning id`
    )
    return { uid, banco: banco.id, catIngreso: ingreso.id, catGasto: gasto.id }
}

function registrar(e, tipo, importe, categoria) {
    return una(
        `insert into public.registros (banco_id, categoria_id, tipo, importe, fecha)
     values ($1, $2, $3, $4, '2026-01-02') returning id`,
        [e.banco, categoria ?? (tipo === 'gasto' ? e.catGasto : e.catIngreso), tipo, importe]
    )
}

async function saldo(banco) {
    const fila = await una(
        'select saldo_actual from public.v_saldos_bancos where id = $1',
        [banco]
    )
    return Number(fila.saldo_actual)
}

beforeAll(async () => {
    db = new PGlite()
    await db.exec(PREPARACION)

    const archivos = readdirSync(CARPETA_MIGRACIONES)
        .filter((nombre) => nombre.endsWith('.sql'))
        .sort()

    for (const archivo of archivos) {
        const sql = readFileSync(new URL(archivo, CARPETA_MIGRACIONES), 'utf8')
        await db.exec(sql)
    }
}, 60_000)

afterAll(async () => {
    await db.close()
})

describe('alta de usuario', () => {
    it('crea el perfil y el fondo de emergencia', async () => {
        const uid = await nuevoUsuario()
        await como(uid)

        const perfil = await una('select preferencia_modo from public.perfiles')
        const fondo = await una(
            'select nombre, configurado from public.objetivos where es_fondo_emergencia'
        )

        expect(perfil.preferencia_modo).toBe('claro')
        expect(fondo).toEqual({ nombre: 'Fondo de emergencia', configurado: false })
    })
})

describe('movimientos y saldos', () => {
    it('suma ingresos y resta gastos en el saldo del banco', async () => {
        const e = await escenario(100)
        await registrar(e, 'ingreso', 50)
        await registrar(e, 'gasto', 30)

        expect(await saldo(e.banco)).toBe(120)
    })

    it('impide un gasto mayor que el saldo', async () => {
        const e = await escenario(100)

        await expect(registrar(e, 'gasto', 500)).rejects.toThrow(/Saldo insuficiente/)
        expect(await saldo(e.banco)).toBe(100)
    })

    it('impide borrar un ingreso que ya se ha gastado', async () => {
        const e = await escenario(0)
        const ingreso = await registrar(e, 'ingreso', 100)
        await registrar(e, 'gasto', 80)

        await expect(
            db.query('delete from public.registros where id = $1', [ingreso.id])
        ).rejects.toThrow(/saldo negativo/)
        expect(await saldo(e.banco)).toBe(20)
    })

    it('impide bajar un ingreso por debajo de lo ya gastado', async () => {
        const e = await escenario(0)
        const ingreso = await registrar(e, 'ingreso', 100)
        await registrar(e, 'gasto', 80)

        await expect(
            db.query('update public.registros set importe = 50 where id = $1', [
                ingreso.id
            ])
        ).rejects.toThrow(/saldo negativo/)
    })

    it('permite borrar un ingreso si queda saldo suficiente', async () => {
        const e = await escenario(100)
        const ingreso = await registrar(e, 'ingreso', 40)

        await db.query('delete from public.registros where id = $1', [ingreso.id])

        expect(await saldo(e.banco)).toBe(100)
    })

    it('impide bajar el saldo inicial por debajo de lo gastado', async () => {
        const e = await escenario(100)
        await registrar(e, 'gasto', 80)

        await expect(
            db.query('update public.bancos set saldo_inicial = 50 where id = $1', [
                e.banco
            ])
        ).rejects.toThrow(/saldo negativo/)
    })

    it('no admite un saldo inicial negativo', async () => {
        const e = await escenario(100)

        await expect(
            db.query('update public.bancos set saldo_inicial = -1 where id = $1', [
                e.banco
            ])
        ).rejects.toThrow(/bancos_saldo_inicial_no_negativo/)
    })

    it('respeta los permisos de ingresos y gastos del banco', async () => {
        const e = await escenario(100)
        await db.query('update public.bancos set permite_gastos = false where id = $1', [
            e.banco
        ])

        await expect(registrar(e, 'gasto', 10)).rejects.toThrow(/no permite realizar gastos/)
    })
})

describe('ajuste de saldo', () => {
    it('crea un movimiento por la diferencia', async () => {
        const e = await escenario(100)

        await db.query("select public.ajustar_saldo($1, 140.5, '2026-12-20', 'Comisión')", [e.banco])

        expect(await saldo(e.banco)).toBe(140.5)
        const mov = await una(
            "select importe, descripcion from public.movimientos_bancos where tipo = 'ajuste'"
        )
        expect(Number(mov.importe)).toBe(40.5)
        expect(mov.descripcion).toBe('Comisión')
    })

    it('no crea nada si el saldo ya coincide', async () => {
        const e = await escenario(100)

        await db.query("select public.ajustar_saldo($1, 100, '2026-12-20')", [e.banco])

        const fila = await una(
            "select count(*)::int n from public.movimientos_bancos where tipo = 'ajuste'"
        )
        expect(fila.n).toBe(0)
    })

    it('puede dejar la cuenta en negativo (descubierto real)', async () => {
        const e = await escenario(100)

        await db.query("select public.ajustar_saldo($1, -25, '2026-12-20')", [e.banco])

        expect(await saldo(e.banco)).toBe(-25)
    })

    it('rechaza más de dos decimales y valores vacíos', async () => {
        const e = await escenario(100)

        await expect(
            db.query("select public.ajustar_saldo($1, 10.123, '2026-12-20')", [e.banco])
        ).rejects.toThrow(/2 decimales/)
        await expect(
            db.query("select public.ajustar_saldo($1, null, '2026-12-20')", [e.banco])
        ).rejects.toThrow(/saldo real y la fecha/)
    })
})

describe('archivar y restaurar bancos', () => {
    it('no archiva un banco con saldo', async () => {
        const e = await escenario(100)

        await expect(
            db.query('select public.archivar_banco($1)', [e.banco])
        ).rejects.toThrow(/saldo distinto de 0/)
    })

    it('archiva un banco con saldo 0 y se puede restaurar', async () => {
        const e = await escenario(0)

        await db.query('select public.archivar_banco($1)', [e.banco])
        expect(
            (await una('select eliminado from public.bancos where id = $1', [e.banco])).eliminado
        ).toBe(true)

        await db.query('select public.restaurar_banco($1)', [e.banco])
        expect(
            (await una('select eliminado from public.bancos where id = $1', [e.banco])).eliminado
        ).toBe(false)
    })

    it('no permite cambiar "eliminado" directamente', async () => {
        const e = await escenario(100)

        await expect(
            db.query('update public.bancos set eliminado = true where id = $1', [e.banco])
        ).rejects.toThrow(/permission denied/)
    })

    it('no permite registrar movimientos en un banco archivado', async () => {
        const e = await escenario(0)
        await db.query('select public.archivar_banco($1)', [e.banco])

        await expect(registrar(e, 'ingreso', 10)).rejects.toThrow(/no existe o está eliminada/)
    })
})

describe('traspasos', () => {
    async function dosBancos(saldoOrigen, saldoDestino = 0) {
        const e = await escenario(saldoOrigen)
        const destino = await una(
            `insert into public.bancos (nombre, saldo_inicial, fecha_inicial)
       values ('Destino', $1, '2026-01-01') returning id`,
            [saldoDestino]
        )
        return { ...e, destino: destino.id }
    }

    it('mueve el dinero entre los dos bancos', async () => {
        const e = await dosBancos(100)

        await db.query("select public.ejecutar_traspaso($1, $2, 40, '2026-12-20', 'ahorro')", [
            e.banco,
            e.destino
        ])

        expect(await saldo(e.banco)).toBe(60)
        expect(await saldo(e.destino)).toBe(40)
    })

    it('rechaza un traspaso mayor que el saldo de origen', async () => {
        const e = await dosBancos(10)

        await expect(
            db.query("select public.ejecutar_traspaso($1, $2, 40, '2026-12-20')", [
                e.banco,
                e.destino
            ])
        ).rejects.toThrow(/Saldo insuficiente/)
    })

    it('rechaza el mismo banco como origen y destino', async () => {
        const e = await dosBancos(100)

        await expect(
            db.query("select public.ejecutar_traspaso($1, $1, 10, '2026-12-20')", [e.banco])
        ).rejects.toThrow(/dos bancos diferentes/)
    })

    it('se puede editar y eliminar', async () => {
        const e = await dosBancos(100)
        const { ejecutar_traspaso: id } = await una(
            "select public.ejecutar_traspaso($1, $2, 40, '2026-12-20')",
            [e.banco, e.destino]
        )

        await db.query("select public.actualizar_traspaso($1, $2, $3, 70, '2026-12-21')", [
            id,
            e.banco,
            e.destino
        ])
        expect(await saldo(e.banco)).toBe(30)
        expect(await saldo(e.destino)).toBe(70)

        await db.query('select public.eliminar_traspaso($1)', [id])
        expect(await saldo(e.banco)).toBe(100)
        expect(await saldo(e.destino)).toBe(0)
    })

    it('no se puede eliminar si el destino ya gastó el dinero', async () => {
        const e = await dosBancos(100)
        const { ejecutar_traspaso: id } = await una(
            "select public.ejecutar_traspaso($1, $2, 40, '2026-12-20')",
            [e.banco, e.destino]
        )
        await una(
            `insert into public.registros (banco_id, categoria_id, tipo, importe, fecha)
       values ($1, $2, 'gasto', 30, '2026-12-21') returning id`,
            [e.destino, e.catGasto]
        )

        await expect(
            db.query('select public.eliminar_traspaso($1)', [id])
        ).rejects.toThrow(/saldo negativo/)
    })
})

describe('presupuestos', () => {
    it('calcula lo gastado en el periodo actual', async () => {
        const e = await escenario(1000)
        await db.query(
            "insert into public.presupuestos (categoria_id, tipo, limite, periodo) values ($1, 'gasto', 200, 'mensual')",
            [e.catGasto]
        )
        await una(
            `insert into public.registros (banco_id, categoria_id, tipo, importe, fecha)
       values ($1, $2, 'gasto', 45.5, (now() at time zone 'Europe/Madrid')::date) returning id`,
            [e.banco, e.catGasto]
        )
        await una(
            `insert into public.registros (banco_id, categoria_id, tipo, importe, fecha)
       values ($1, $2, 'gasto', 99, '2020-01-01') returning id`,
            [e.banco, e.catGasto]
        )

        const fila = await una('select gastado from public.v_presupuestos')

        expect(Number(fila.gastado)).toBe(45.5)
    })
})

describe('seguridad', () => {
    it('cada usuario solo ve sus datos', async () => {
        const a = await escenario(100)
        await registrar(a, 'ingreso', 10)
        const b = await escenario(500)

        await como(b.uid)
        const bancos = await db.query('select id from public.v_saldos_bancos')
        const movimientos = await db.query('select id from public.movimientos_bancos')

        expect(bancos.rows.map((f) => f.id)).toEqual([b.banco])
        expect(movimientos.rows).toHaveLength(0)
    })

    it('un usuario no puede ajustar ni archivar el banco de otro', async () => {
        const a = await escenario(100)
        const b = await escenario(0)

        await como(b.uid)

        await expect(
            db.query("select public.ajustar_saldo($1, 0, '2026-12-20')", [a.banco])
        ).rejects.toThrow(/no existe/)
        await expect(
            db.query('select public.archivar_banco($1)', [a.banco])
        ).rejects.toThrow(/no existe/)
    })

    it('un usuario no puede registrar un movimiento en el banco de otro', async () => {
        const a = await escenario(100)
        const b = await escenario(100)

        await como(b.uid)

        await expect(
            una(
                `insert into public.registros (banco_id, categoria_id, tipo, importe, fecha)
         values ($1, $2, 'ingreso', 10, '2026-01-02') returning id`,
                [a.banco, b.catIngreso]
            )
        ).rejects.toThrow()
    })

    it('no se pueden escribir movimientos ni traspasos directamente', async () => {
        const e = await escenario(100)

        await expect(
            db.query(
                `insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha)
         values ($1, $2, 'ajuste', 999, '2026-01-01')`,
                [e.uid, e.banco]
            )
        ).rejects.toThrow(/permission denied/)
        await expect(
            db.query('delete from public.traspasos')
        ).rejects.toThrow(/permission denied/)
    })

    it('las funciones internas y TRUNCATE no están al alcance de los usuarios', async () => {
        const e = await escenario(100)

        await expect(
            db.query('select public.saldo_bloqueado($1)', [e.banco])
        ).rejects.toThrow(/permission denied/)
        await expect(db.query('truncate public.traspasos')).rejects.toThrow(
            /permission denied/
        )
    })
    it('sin segundo factor no se ven ni se escriben datos', async () => {
        const e = await escenario(100)
        await registrar(e, 'ingreso', 10)

        await comoSinSegundoFactor(e.uid)

        for (const tabla of ['bancos', 'registros', 'categorias', 'perfiles',
            'objetivos', 'movimientos_bancos', 'v_saldos_bancos', 'v_operaciones']) {
            const { rows } = await db.query(`select * from public.${tabla}`)
            expect(rows, tabla).toHaveLength(0)
        }
        await expect(
            db.query(
                `insert into public.categorias (nombre, tipo) values ('Otra', 'gasto')`
            )
        ).rejects.toThrow(/row-level security/)

        // Al volver a aal2 todo sigue intacto.
        await como(e.uid)
        expect(await saldo(e.banco)).toBe(110)
    })

    it('sin segundo factor no se puede llamar a las funciones de la app', async () => {
        const e = await escenario(100)
        await comoSinSegundoFactor(e.uid)

        const uuid = '00000000-0000-0000-0000-000000000000'
        const llamadas = [
            ["select public.ajustar_saldo($1, 0, '2026-12-20')", [e.banco]],
            ['select public.archivar_banco($1)', [e.banco]],
            ['select public.restaurar_banco($1)', [e.banco]],
            ["select public.ejecutar_traspaso($1, $1, 10, '2026-12-20')", [e.banco]],
            ["select public.actualizar_traspaso($1, 1, 2, 10, '2026-12-20')", [uuid]],
            ['select public.eliminar_traspaso($1)', [uuid]]
        ]
        for (const [sql, params] of llamadas) {
            await expect(db.query(sql, params), sql).rejects.toThrow(/segundo factor/)
        }
    })
    it('un visitante sin sesión no puede leer nada', async () => {
        await escenario(100)
        await comoAnonimo()

        await expect(db.query('select * from public.bancos')).rejects.toThrow(
            /permission denied/
        )
        await expect(
            db.query('select * from public.v_saldos_bancos')
        ).rejects.toThrow(/permission denied/)
    })
})
describe('cuenta compartida', () => {
    async function vincular(miembro, propietario) {
        await db.exec('reset role')
        await db.query(
            'insert into public.cuentas_compartidas (miembro_id, propietario_id) values ($1, $2)',
            [miembro, propietario]
        )
    }

    it('el miembro ve y escribe en los datos del propietario', async () => {
        const e = await escenario(100)
        await registrar(e, 'ingreso', 10)
        const miembro = await nuevoUsuario()
        await vincular(miembro, e.uid)

        await como(miembro)
        expect(await saldo(e.banco)).toBe(110)

        const nuevo = await registrar(e, 'gasto', 20)
        const fila = await una('select usuario_id from public.registros where id = $1', [nuevo.id])
        expect(fila.usuario_id).toBe(e.uid)

        await db.query("select public.ajustar_saldo($1, 200, '2026-12-20')", [e.banco])
        expect(await saldo(e.banco)).toBe(200)

        await como(e.uid)
        expect(await saldo(e.banco)).toBe(200)
    })

    it('un tercero sigue sin ver nada', async () => {
        const e = await escenario(100)
        const miembro = await nuevoUsuario()
        await vincular(miembro, e.uid)
        const otro = await escenario(50)

        await como(otro.uid)
        const bancos = await db.query('select id from public.v_saldos_bancos')
        expect(bancos.rows.map((f) => f.id)).toEqual([otro.banco])
    })

    it('el miembro no puede crear ni leer vínculos', async () => {
        const e = await escenario(100)
        const miembro = await nuevoUsuario()

        await como(miembro)
        await expect(
            db.query(
                'insert into public.cuentas_compartidas (miembro_id, propietario_id) values ($1, $2)',
                [miembro, e.uid]
            )
        ).rejects.toThrow(/permission denied/)
        await expect(db.query('select * from public.cuentas_compartidas')).rejects.toThrow(
            /permission denied/
        )
    })
})