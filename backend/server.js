const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'quiniela_2026_super_secreta_key';

app.use(cors({ origin: '*' }));
app.use(express.json());

/* ======================================================
   ✅ CALCULAR TABLA DE GRUPO (FIFA)
====================================================== */
function calcularTablaGrupo(partidos) {
    const tabla = {};

    partidos.forEach(p => {
        if (p.estado !== 'Finalizado') return;

        const l = p.equipo_local;
        const v = p.equipo_visitante;

        if (!tabla[l]) tabla[l] = { pts: 0, gf: 0, gc: 0 };
        if (!tabla[v]) tabla[v] = { pts: 0, gf: 0, gc: 0 };

        const gl = p.goles_local;
        const gv = p.goles_visitante;

        tabla[l].gf += gl;
        tabla[l].gc += gv;

        tabla[v].gf += gv;
        tabla[v].gc += gl;

        if (gl > gv) tabla[l].pts += 3;
        else if (gl < gv) tabla[v].pts += 3;
        else {
            tabla[l].pts += 1;
            tabla[v].pts += 1;
        }
    });

    return Object.entries(tabla)
        .map(([equipo, data]) => ({
            equipo,
            ...data,
            dg: data.gf - data.gc
        }))
        .sort((a, b) =>
            b.pts - a.pts ||
            b.dg - a.dg ||
            b.gf - a.gf
        );
}

/* ======================================================
   ✅ CALCULAR Y GUARDAR TABLAS REALES
====================================================== */
app.post('/api/admin/calcular-tablas', async (req, res) => {
    try {
        const [partidos] = await db.execute('SELECT * FROM partidos');

        const grupos = {};

        partidos.forEach(p => {
            if (!grupos[p.grupo]) grupos[p.grupo] = [];
            grupos[p.grupo].push(p);
        });

        // Limpiar antes
        await db.execute('DELETE FROM posiciones_reales');

        for (const grupo in grupos) {
            const tabla = calcularTablaGrupo(grupos[grupo]);

            for (let i = 0; i < tabla.length; i++) {
                await db.execute(
                    `INSERT INTO posiciones_reales (grupo, pais, posicion) VALUES (?, ?, ?)`,
                    [grupo, tabla[i].equipo, i + 1]
                );
            }
        }

        res.json({ mensaje: "✅ Tablas calculadas correctamente" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error calculando tablas' });
    }
});

/* ======================================================
   ✅ REGISTRO
====================================================== */
app.post('/api/registro', async (req, res) => {
    const { nombre, cedula, email, telefono, password } = req.body;

    if (!nombre || !email || !password) {
        return res.status(400).json({ error: 'Campos obligatorios faltantes' });
    }

    try {
        const hash = await bcrypt.hash(password, 10);

        await db.execute(
            `INSERT INTO usuarios (nombre, cedula, email, telefono, password)
             VALUES (?, ?, ?, ?, ?)`,
            [nombre, cedula || null, email, telefono || null, hash]
        );

        res.json({ mensaje: 'Usuario registrado' });

    } catch (error) {
        res.status(500).json({ error: 'Error registro' });
    }
});

/* ======================================================
   ✅ LOGIN
====================================================== */
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const [rows] = await db.execute('SELECT * FROM usuarios WHERE email=?', [email]);
        if (rows.length === 0) return res.status(401).json({ error: 'Credenciales incorrectas' });

        const usuario = rows[0];
        const ok = await bcrypt.compare(password, usuario.password);
        if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

        const token = jwt.sign(
            { usuario_id: usuario.id },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, usuario });

    } catch {
        res.status(500).json({ error: 'Error login' });
    }
});

/* ======================================================
   ✅ ADMIN: ACTUALIZAR RESULTADO
====================================================== */
app.post('/api/admin/actualizar-partido', async (req, res) => {
    const { partido_id, goles_local, goles_visitante } = req.body;

    // ✅ VALIDACIÓN
    if (goles_local < 0 || goles_visitante < 0) {
        return res.status(400).json({ error: 'No se permiten negativos' });
    }

    await db.execute(
        `UPDATE partidos 
         SET goles_local=?, goles_visitante=?, estado='Finalizado'
         WHERE id=?`,
        [goles_local, goles_visitante, partido_id]
    );

    res.json({ mensaje: 'Resultado guardado' });
});

/* ======================================================
   ✅ CALCULAR PUNTOS COMPLETO (CORREGIDO)
====================================================== */
app.post('/api/admin/calcular-puntos', async (req, res) => {
    try {

        // ✅ RESETEAR
        await db.execute('UPDATE quinielas SET puntos_totales = 0');

        // ✅ PARTIDOS
        const [pronosticos] = await db.execute(`
            SELECT pro.*, par.goles_local, par.goles_visitante
            FROM pronosticos pro
            JOIN partidos par ON pro.partido_id = par.id
            WHERE par.estado='Finalizado'
        `);

        for (const p of pronosticos) {
            let pts = 0;

            const t1 = p.pronostico_local > p.pronostico_visitante ? 'L'
                    : p.pronostico_local < p.pronostico_visitante ? 'V' : 'E';

            const t2 = p.goles_local > p.goles_visitante ? 'L'
                    : p.goles_local < p.goles_visitante ? 'V' : 'E';

            if (p.pronostico_local === p.goles_local &&
                p.pronostico_visitante === p.goles_visitante) {
                pts = 5;
            } else if (t1 === t2) {
                pts = 3;
            }

            await db.execute(
                'UPDATE pronosticos SET puntos_ganados=? WHERE id=?',
                [pts, p.id]
            );
        }

        // ✅ SUMAR PARTIDOS
        await db.execute(`
            UPDATE quinielas q
            SET puntos_totales = (
                SELECT COALESCE(SUM(puntos_ganados),0)
                FROM pronosticos p
                WHERE p.quiniela_id = q.id
            )
        `);

        // ✅ AGREGAR +10 TABLA
        const [reales] = await db.execute('SELECT * FROM posiciones_reales');
        const [usuarios] = await db.execute('SELECT * FROM tablaposicionespronostico');

        for (const u of usuarios) {
            const acierto = reales.find(r =>
                r.grupo === u.grupo &&
                r.posicion === u.posicion_pronostico &&
                r.pais === u.pais
            );

            if (acierto) {
                await db.execute(`
                    UPDATE quinielas
                    SET puntos_totales = puntos_totales + 10
                    WHERE id = ?
                `, [u.quiniela_id]);
            }
        }

        res.json({ mensaje: '✅ Puntos recalculados correctamente' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error cálculo puntos' });
    }
});

/* ======================================================
   ✅ RANKING
====================================================== */
app.get('/api/ranking', async (req, res) => {
    const [r] = await db.execute(`
        SELECT u.nombre, q.puntos_totales
        FROM quinielas q
        JOIN usuarios u ON q.usuario_id = u.id
        ORDER BY q.puntos_totales DESC
    `);

    res.json(r);
});
/* ======================================================
   ✅ OBTENER PARTIDOS CON SESIÓN (IMPORTANTE)
====================================================== */
app.get('/api/partidos', async (req, res) => {
    const token = req.headers['authorization'];
    let usuario_id = null;

    if (token) {
        try {
            const verificado = jwt.verify(token, JWT_SECRET);
            usuario_id = verificado.usuario_id;
        } catch (err) {
            console.log("Token inválido");
        }
    }

    try {
        // ✅ Si tiene sesión, traer pronósticos
        if (usuario_id) {
            const [quinielas] = await db.execute(
                'SELECT id FROM quinielas WHERE usuario_id = ? LIMIT 1',
                [usuario_id]
            );

            if (quinielas.length > 0) {
                const quiniela_id = quinielas[0].id;

                const [partidos] = await db.execute(`
                    SELECT p.*, pr.pronostico_local, pr.pronostico_visitante
                    FROM partidos p
                    LEFT JOIN pronosticos pr 
                        ON p.id = pr.partido_id 
                        AND pr.quiniela_id = ?
                    ORDER BY p.fecha_partido ASC
                `, [quiniela_id]);

                return res.json(partidos);
            }
        }

        // ✅ Si no hay sesión
        const [partidos] = await db.execute(`
            SELECT * FROM partidos
            ORDER BY fecha_partido ASC
        `);

        res.json(partidos);

    } catch (error) {
        console.error("Error en /api/partidos:", error);
        res.status(500).json({ error: 'Error obteniendo partidos' });
    }
});

const path = require('path');
/* ======================================================
   ✅ GUARDAR QUINIELA
====================================================== */
app.post('/api/guardar-quiniela', async (req, res) => {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(401).json({ error: 'No autorizado' });
    }

    let usuario_id;

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        usuario_id = decoded.usuario_id;
    } catch (err) {
        return res.status(401).json({ error: 'Token inválido' });
    }

    const { quiniela_id, predicciones, posiciones, grupo } = req.body;

    try {
        // ✅ Obtener o crear quiniela
        let [q] = await db.execute(
            'SELECT id FROM quinielas WHERE usuario_id=? LIMIT 1',
            [usuario_id]
        );

        let q_id;

        if (q.length > 0) {
            q_id = q[0].id;
        } else {
            const [insert] = await db.execute(
                'INSERT INTO quinielas (usuario_id, puntos_totales) VALUES (?,0)',
                [usuario_id]
            );
            q_id = insert.insertId;
        }

        // ✅ Guardar pronósticos
        for (const p of predicciones) {
            await db.execute(`
                INSERT INTO pronosticos (quiniela_id, partido_id, pronostico_local, pronostico_visitante)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                pronostico_local=VALUES(pronostico_local),
                pronostico_visitante=VALUES(pronostico_visitante)
            `, [q_id, p.partido_id, p.pronostico_local, p.pronostico_visitante]);
        }

        // ✅ Guardar posiciones de grupo
        for (const pos of posiciones) {
            await db.execute(`
                INSERT INTO tablaposicionespronostico (quiniela_id, grupo, posicion_pronostico, pais)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                pais=VALUES(pais)
            `, [q_id, grupo, pos.lugar, pos.pais]);
        }

        res.json({ mensaje: '✅ Quiniela guardada correctamente' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error guardando quiniela' });
    }
});
/* ======================================================
   ✅ OBTENER POSICIONES GUARDADAS POR EL USUARIO
====================================================== */
app.get('/api/posiciones-guardadas', async (req, res) => {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(401).json({ error: 'No autorizado' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const usuario_id = decoded.usuario_id;

        // 1. Buscar la quiniela asignada a este usuario
        const [quinielas] = await db.execute(
            'SELECT id FROM quinielas WHERE usuario_id = ? LIMIT 1',
            [usuario_id]
        );

        // Si el usuario es nuevo y no tiene registros todavía, devolvemos un arreglo vacío
        if (quinielas.length === 0) {
            return res.json([]);
        }

        const quiniela_id = quinielas[0].id;

        // 2. Traer las posiciones que guardó para los grupos
        const [posiciones] = await db.execute(
            `SELECT grupo, posicion_pronostico, pais 
             FROM tablaposicionespronostico 
             WHERE quiniela_id = ?`,
            [quiniela_id]
        );

        // Devolvemos los datos tal cual están en la base de datos
        res.json(posiciones);

    } catch (error) {
        console.error("Error en /api/posiciones-guardadas:", error);
        res.status(500).json({ error: 'Error obteniendo posiciones guardadas' });
    }
});
``
// ✅ SERVIR FRONTEND
app.use(express.static(path.join(__dirname, '../frontend')));

/* ====================================================== */
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});