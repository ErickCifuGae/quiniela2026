// Archivo: backend/importarPartidos.js
const axios = require('axios');
const db = require('./db');

// Configuración de la API (Debes registrarte en api-football.com para obtener tu llave)
const API_KEY = 'TU_TOKEN_DE_API_FOOTBALL_AQUÍ'; 
const BASE_URL = 'https://v3.football.api-sports.io';

async function importarCalendarioMundial() {
    try {
        console.log('⏳ Conectando con la API de Fútbol para descargar el Mundial 2026...');

        const configuracion = {
            method: 'get',
            url: `${BASE_URL}/fixtures?league=1&season=2026`, 
            headers: {
                'x-apisports-key': API_KEY // <-- CORRECCIÓN: Cambiado de 'x-rapidapi-key' a 'x-apisports-key'
            }
        };

        const respuesta = await axios(configuracion);
        const partidosAPI = respuesta.data.response;

        if (!partidosAPI || partidosAPI.length === 0) {
            console.log('❌ No se encontraron partidos. Verifica tu API Key o el ID de la liga.');
            return;
        }

        console.log(`⚽ Se encontraron ${partidosAPI.length} partidos. Insertando en la base de datos...`);

        for (const juego of partidosAPI) {
            // 1. Extraer el ID único de la API
            const id = juego.fixture.id;
            const local = juego.teams.home.name;
            const visitante = juego.teams.away.name;
            const fecha = juego.fixture.date; // Viene en formato ISO listo para MySQL
            
            // 2. Determinar la fase del partido según la API
            let fase = 'Grupos';
            const rda = juego.fixture.round.toLowerCase();
            if (rda.includes('round of 32')) fase = 'Dieciseisavos';
            else if (rda.includes('round of 16')) fase = 'Octavos';
            else if (rda.includes('quarter-finals')) fase = 'Cuartos';
            else if (rda.includes('semi-finals')) fase = 'Semifinal';
            else if (rda.includes('3rd place')) fase = 'Tercer Puesto';
            else if (rda.includes('final')) fase = 'Final';

            // 3. Extraer el grupo (La API suele devolverlo como "Group A", "Group B", etc.)
            let grupo = null;
            if (fase === 'Grupos' && juego.texture?.round) {
                // Extrae la última letra del texto "Group A"
                grupo = juego.fixture.round.trim().slice(-1); 
            }

            // 4. Insertar o actualizar en MySQL
            const sql = `
                INSERT INTO Partidos (id, equipo_local, equipo_visitante, grupo, fase, fecha_partido, estado)
                VALUES (?, ?, ?, ?, ?, ?, 'Pendiente')
                ON DUPLICATE KEY UPDATE
                equipo_local = VALUES(equipo_local),
                equipo_visitante = VALUES(equipo_visitante),
                fecha_partido = VALUES(fecha_partido);
            `;

            await db.execute(sql, [id, local, visitante, grupo, fase, fecha]);
        }

        console.log('✅ ¡Los 104 partidos reales del Mundial 2026 han sido cargados a tu MySQL!');
        process.exit(); // Cierra el script de manera limpia

    } catch (error) {
        console.error('❌ Error crítico al importar partidos:', error.message);
        process.exit(1);
    }
}

// Ejecutar la función
importarCalendarioMundial();