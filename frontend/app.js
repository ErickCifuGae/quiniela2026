const URL_API = 'http://192.160.1.37:3000/api';
const token = localStorage.getItem('token_quiniela');

// Diagnóstico inicial en la consola del navegador
console.log("=== DIAGNÓSTICO DE SESIÓN ===");
console.log("Token actual:", token);

if (!token) {
    alert("No se encontró una sesión activa. Redirigiendo al Login.");
    window.location.href = 'index.html';
}

document.getElementById('nombre-usuario-pantalla').textContent = localStorage.getItem('usuario_nombre') || 'Participante';

document.getElementById('btn-cerrar-sesion').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'index.html';
});

// Diccionario de banderas
const banderasPaises = {
    // Anfitriones Mundial 2026
    'México': 'mx',
    'Estados Unidos': 'us',
    'Canadá': 'ca',

    // CONMEBOL
    'Argentina': 'ar',
    'Brasil': 'br',
    'Uruguay': 'uy',
    'Ecuador': 'ec',
    'Colombia': 'co',
    'Paraguay': 'py',
    'Chile': 'cl',
    'Perú': 'pe',
    'Venezuela': 've',
    'Bolivia': 'bo',

    // UEFA
    'España': 'es',
    'Francia': 'fr',
    'Alemania': 'de',
    'Inglaterra': 'gb',
    'Portugal': 'pt',
    'Italia': 'it',
    'Bélgica': 'be',
    'Países Bajos': 'nl',
    'Croacia': 'hr',
    'Dinamarca': 'dk',
    'Suiza': 'ch',
    'Polonia': 'pl',
    'Serbia': 'rs',
    'Austria': 'at',
    'Chequia': 'cz',
    'Suecia': 'se',
    'Noruega': 'no',
    'Ucrania': 'ua',
    'Turquía': 'tr',

    // CAF
    'Marruecos': 'ma',
    'Senegal': 'sn',
    'Egipto': 'eg',
    'Nigeria': 'ng',
    'Túnez': 'tn',
    'Argelia': 'dz',
    'Camerún': 'cm',
    'Costa de Marfil': 'ci',
    'Ghana': 'gh',
    'Sudáfrica': 'za',
    'Mali': 'ml',

    // AFC
    'Japón': 'jp',
    'Corea del Sur': 'kr',
    'Australia': 'au',
    'Arabia Saudita': 'sa',
    'Irán': 'ir',
    'Qatar': 'qa',
    'Catar': 'qa',
    'Irak': 'iq',
    'Emiratos Árabes Unidos': 'ae',
    'Uzbekistán': 'uz',

    // CONCACAF
    'Costa Rica': 'cr',
    'Panamá': 'pa',
    'Jamaica': 'jm',
    'Honduras': 'hn',
    'El Salvador': 'sv',
    'Guatemala': 'gt',

    // OFC
    'Bosnia y Herzegovina': 'ba',
    'Nueva Zelanda': 'nz'
};

let todosLosPartidos = [];
let posicionesGuardadas = []; 
let grupoSeleccionado = '';
let intervaloContador = null; // Guardará el temporizador para poder limpiarlo al cambiar de grupo
const listaLetrasGrupos = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

document.addEventListener('DOMContentLoaded', async () => {

    // =========================
    // ✅ ELEMENTOS DEL DOM
    // =========================
    const modal = document.getElementById('modal-reglas');
    const btnAbrir = document.getElementById('btn-ver-reglas');
    const btnCerrar = document.getElementById('cerrar-modal');

    const nombreUsuario = document.getElementById('nombre-usuario-pantalla');
    const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');

    // =========================
    // ✅ VALIDACIÓN DE TOKEN
    // =========================
    if (!token) {
        alert("No se encontró una sesión activa. Redirigiendo al Login.");
        window.location.href = 'index.html';
        return;
    }

    // =========================
    // ✅ CONFIGURACIÓN UI
    // =========================
    if (nombreUsuario) {
        nombreUsuario.textContent = localStorage.getItem('usuario_nombre') || 'Participante';
    }

    if (btnCerrarSesion) {
        btnCerrarSesion.addEventListener('click', () => {
            localStorage.clear();
            window.location.href = 'index.html';
        });
    }

    // =========================
    // ✅ MODAL DE REGLAS
    // =========================
    console.log("Botón reglas:", btnAbrir);
    console.log("Modal:", modal);

    if (btnAbrir && modal) {
        btnAbrir.addEventListener('click', () => {
            console.log("CLICK ✅");
            modal.classList.add('show');
        });
    }

    if (btnCerrar && modal) {
        btnCerrar.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('show');
        }
    });

    if (modal && !localStorage.getItem('reglas_mostradas')) {
        modal.classList.add('show');
        localStorage.setItem('reglas_mostradas', 'true');
    }

    // =========================
    // ✅ CARGA DE DATOS
    // =========================
    await cargarDatosDesdeBD();
    renderizarTarjetasGrupos();

    document.getElementById('btn-volver-grupos').addEventListener('click', () => {
        if (intervaloContador) clearInterval(intervaloContador);
        document.getElementById('vista-detalle-grupo').classList.add('oculto');
        document.getElementById('vista-grupos').classList.remove('oculto');
    });

});

async function cargarDatosDesdeBD() {
    try {
        console.log("Solicitando partidos a:", `${URL_API}/partidos`);
        const respuestaPartidos = await fetch(`${URL_API}/partidos`, {
            headers: { 'Authorization': token }
        });
        
        if (!respuestaPartidos.ok) {
            throw new Error(`Error en el servidor: Status ${respuestaPartidos.status}`);
        }

        todosLosPartidos = await respuestaPartidos.json();
        console.log("Partidos cargados con éxito:", todosLosPartidos);

        if (todosLosPartidos.length === 0) {
            alert("⚠️ Alerta: La base de datos no devolvió ningún partido. Verifica si ejecutaste el script SQL para poblar las tablas.");
        }

        // Cargar posiciones guardadas de respaldo
        try {
            const respuestaPosiciones = await fetch(`${URL_API}/posiciones-guardadas`, {
                headers: { 'Authorization': token }
            });
            if (respuestaPosiciones.ok) {
                posicionesGuardadas = await respuestaPosiciones.json();
                console.log("Posiciones previas cargadas:", posicionesGuardadas);
            }
        } catch (e) {
            console.warn("No se pudieron cargar posiciones previas, continuando con la tabla limpia:", e);
        }

    } catch (error) {
        console.error('Error crítico en cargarDatosDesdeBD:', error);
        alert(`No se pudo conectar con el servidor backend.\nDetalles: ${error.message}\n\nAsegúrate de que tu servidor Node.js esté corriendo en el puerto 3000.`);
    }
}

function renderizarTarjetasGrupos() {
    const contenedor = document.getElementById('vista-grupos');
    contenedor.innerHTML = '';

    listaLetrasGrupos.forEach(letra => {
        const partidosDelGrupo = todosLosPartidos.filter(p => p.grupo === letra);
        
        const equiposSet = new Set();
        partidosDelGrupo.forEach(p => {
            if(p.equipo_local) equiposSet.add(p.equipo_local);
            if(p.equipo_visitante) equiposSet.add(p.equipo_visitante);
        });
        const listaEquipos = Array.from(equiposSet);

        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-grupo-menu';
        tarjeta.innerHTML = `
            <h3>GRUPO ${letra}</h3>
            <p class="equipos-mini">${listaEquipos.length > 0 ? listaEquipos.join(' • ') : 'Por definir'}</p>
            <button class="btn-ingresar-grupo">Llenar / Modificar →</button>
        `;
        
        tarjeta.querySelector('.btn-ingresar-grupo').addEventListener('click', () => {
            abrirDetalleGrupo(letra, listaEquipos);
        });

        contenedor.appendChild(tarjeta);
    });
}

function obtenerBanderaURL(pais) {
    const codigo = banderasPaises[pais] || 'un';
    return `https://flagcdn.com/w40/${codigo}.png`;
}

async function abrirDetalleGrupo(letra, equipos) {
    grupoSeleccionado = letra;
    console.log(`Abriendo Grupo ${letra} con los siguientes equipos asociados:`, equipos);
    
    // Si ya había un temporizador activo de otro grupo, lo borramos para no saturar memoria
    if (intervaloContador) clearInterval(intervaloContador);

    document.getElementById('vista-grupos').classList.add('oculto');
    document.getElementById('vista-detalle-grupo').classList.remove('oculto');
    document.getElementById('titulo-grupo-activo').textContent = `Fase de Grupos - GRUPO ${letra}`;

    const partidosGrupo = todosLosPartidos.filter(p => p.grupo === letra);
    const contenedorPartidos = document.getElementById('contenedor-partidos-grupo');
    contenedorPartidos.innerHTML = '';

    const ahora = new Date();
    let yaExpiroAlgúnPartido = false;

    // 1. RENDERIZAR ESTRUCTURA DE PARTIDOS CON FECHA Y CUENTA REGRESIVA
    partidosGrupo.forEach(partido => {
        const fechaPartido = new Date(partido.fecha_partido);
        const partidoBloqueado = ahora >= fechaPartido;
        
        if (partidoBloqueado) yaExpiroAlgúnPartido = true;

        const golesLocal = (partido.pronostico_local !== null && partido.pronostico_local !== undefined) ? partido.pronostico_local : '';
        const golesVisitante = (partido.pronostico_visitante !== null && partido.pronostico_visitante !== undefined) ? partido.pronostico_visitante : '';

        // Formatear la fecha de manera legible (Ej: "11 de junio, 15:00 hs")
        const opcionesFecha = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
        const fechaFormateada = fechaPartido.toLocaleDateString('es-ES', opcionesFecha);

        const item = document.createElement('div');
        item.className = 'tarjeta-partido-edicion';
        item.style.position = 'relative';
        
        item.innerHTML = `
            <div class="info-cabecera-partido" style="display: flex; justify-content: space-between; font-size: 12px; color: #666; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px dashed #eee;">
                <span>📅 ${fechaFormateada} hs</span>
                <span class="cuenta-regresiva" id="timer-${partido.id}" data-deadline="${partido.fecha_partido}" style="font-weight: bold; color: #d9534f;">Calculando...</span>
            </div>

            <div class="partido-fila">
                <div class="bloque-equipo local">
                    <img src="${obtenerBanderaURL(partido.equipo_local)}" class="bandera-img" alt="">
                    <span class="team-name">${partido.equipo_local}</span>
                </div>
                
                <input type="number" min="0" 
                    class="input-marcador-q" 
                    data-partido="${partido.id}" 
                    data-tipo="local" 
                    value="${golesLocal}" 
                    placeholder="-"
                    ${partidoBloqueado ? 'disabled' : ''}> 
                
                <span class="vs">vs</span>
                
                <input type="number" min="0" 
                    class="input-marcador-q" 
                    data-partido="${partido.id}" 
                    data-tipo="visitante" 
                    value="${golesVisitante}" 
                    placeholder="-"
                    ${partidoBloqueado ? 'disabled' : ''}>
                
                <div class="bloque-equipo visitante">
                    <span class="team-name">${partido.equipo_visitante}</span>
                    <img src="${obtenerBanderaURL(partido.equipo_visitante)}" class="bandera-img" alt="">
                </div>
            </div>
            <div id="alerta-${partido.id}">
                ${partidoBloqueado ? '<span class="alerta-bloqueo">🔒 Tiempo límite expirado para este partido</span>' : ''}
            </div>
        `;
        contenedorPartidos.appendChild(item);
    });

    // ACTIVAR EL RELOJ DINÁMICO (Corre inmediatamente y luego cada segundo)
    actualizarRelojes(); 
    intervaloContador = setInterval(actualizarRelojes, 1000);

    // 2. RENDERIZAR SELECTORES DE TABLA DE POSICIONES
    const contenedorTabla = document.getElementById('tabla-prediccion-posiciones');
    contenedorTabla.innerHTML = '';

    const posicionesDelGrupoActual = posicionesGuardadas.filter(pos => pos.grupo === letra);

    for (let i = 1; i <= 4; i++) {
        const filaPosicion = document.createElement('div');
        filaPosicion.className = 'fila-lugar-tabla';
        
        const registroPrevio = posicionesDelGrupoActual.find(pos => (pos.lugar === i || pos.posicion_pronostico === i));
        const paisGuardado = registroPrevio ? registroPrevio.pais : '';

        let opcionesHTML = `<option value="">-- Selecciona un país --</option>`;
        equipos.forEach(eq => {
            const seleccionado = (eq === paisGuardado) ? 'selected' : '';
            opcionesHTML += `<option value="${eq}" ${seleccionado}>${eq}</option>`;
        });

        filaPosicion.innerHTML = `
            <span class="numero-posicion">${i}° Lugar:</span>
            <select class="select-posicion-pais" data-lugar="${i}" ${yaExpiroAlgúnPartido ? 'disabled' : ''}>
                ${opcionesHTML}
            </select>
        `;
        contenedorTabla.appendChild(filaPosicion);
    }

    const btnGuardar = document.getElementById('btn-guardar-grupo');
    if (yaExpiroAlgúnPartido) {
     
        btnGuardar.disabled = false;
        btnGuardar.style.opacity = "1";
        btnGuardar.innerText = "💾 Guardar / Modificar Pronósticos";

    } else {
        btnGuardar.disabled = false;
        btnGuardar.style.opacity = "1";
        btnGuardar.innerText = "💾 Guardar / Modificar Pronósticos";
    }
}

// FUNCIÓN QUE ACTUALIZA LOS TEMPORIZADORES SEGUNDO A SEGUNDO
function actualizarRelojes() {
    const ahora = new Date().getTime();
    const relojes = document.querySelectorAll('.cuenta-regresiva');

    relojes.forEach(reloj => {
        const fechaLimite = new Date(reloj.dataset.deadline).getTime();
        const diferencia = fechaLimite - ahora;

        if (diferencia <= 0) {
            reloj.innerHTML = "🔒 Cerrado";
            reloj.style.color = "#d9534f";
            
            // Si expira en tiempo real, bloqueamos los inputs de ese partido
            const partidoId = reloj.id.replace('timer-', '');
            const inputs = document.querySelectorAll(`[data-partido="${partidoId}"]`);
            inputs.forEach(input => input.disabled = true);
            
            // Colocamos el mensaje de alerta debajo del partido si no existe ya
            const contenedorAlerta = document.getElementById(`alerta-${partidoId}`);
            if (contenedorAlerta && !contenedorAlerta.querySelector('.alerta-bloqueo')) {
                contenedorAlerta.innerHTML = '<span class="alerta-bloqueo">🔒 Tiempo límite expirado para este partido</span>';
                
                // Deshabilitamos el botón de guardado general del grupo
                const btnGuardar = document.getElementById('btn-guardar-grupo');
                btnGuardar.disabled = true;
                btnGuardar.style.opacity = "0.5";
                btnGuardar.innerText = "🔒 Pronósticos Cerrados";
            }
        } else {
            // Desglose del tiempo restante
            const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
            const horas = Math.floor((diferencia % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutos = Math.floor((diferencia % (1000 * 60 * 60)) / (1000 * 60));
            const segundos = Math.floor((diferencia % (1000 * 60)) / 1000);

            reloj.innerHTML = `⏳ Faltan: ${dias}d ${horas}h ${minutos}m ${segundos}s`;
            reloj.style.color = "#5cb85c"; // Verde amigable mientras quede tiempo libre
        }
    });
}

// Lógica de guardado en base de datos
document.getElementById('btn-guardar-grupo').addEventListener('click', async () => {
    const inputs = document.querySelectorAll('.input-marcador-q');
    const selectores = document.querySelectorAll('.select-posicion-pais');
    
    const prediccionesPartidos = [];
    let mapaPartidos = {};

    inputs.forEach(input => {
        const id = input.dataset.partido;
        const tipo = input.dataset.tipo;
        if (!mapaPartidos[id]) mapaPartidos[id] = {};
        mapaPartidos[id][tipo] = input.value;
    });

    for (const id in mapaPartidos) {
        if(mapaPartidos[id].local !== '' && mapaPartidos[id].visitante !== '') {
            prediccionesPartidos.push({
                partido_id: parseInt(id),
                pronostico_local: parseInt(mapaPartidos[id].local),
                pronostico_visitante: parseInt(mapaPartidos[id].visitante)
            });
        }
    }

    const posicionesTabla = [];
    let posicionesValidas = true;
    let paisesSeleccionados = [];

    selectores.forEach(select => {
        const lugar = select.dataset.lugar;
        const pais = select.value;
        
        if(!pais || paisesSeleccionados.includes(pais)) {
            posicionesValidas = false;
        }
        paisesSeleccionados.push(pais);
        posicionesTabla.push({ lugar: parseInt(lugar), pais: pais });
    });

    if(prediccionesPartidos.length === 0 || !posicionesValidas) {
        alert('Por favor, completa todos los marcadores y ordena los 4 lugares de la tabla sin repetir países.');
        return;
    }

    try {
        const respuesta = await fetch(`${URL_API}/guardar-quiniela`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ 
                quiniela_id: 1, 
                predicciones: prediccionesPartidos,
                posiciones: posicionesTabla,
                grupo: grupoSeleccionado
            })
        });

        if(respuesta.ok) {
            alert(`¡Tus pronósticos del Grupo ${grupoSeleccionado} fueron procesados correctamente!`);
            await cargarDatosDesdeBD(); 
            document.getElementById('btn-volver-grupos').click();
        } else {
            alert('Error al intentar almacenar tus datos.');
        }
    } catch (error) {
        alert('Ocurrió un error en la conexión con el servidor.');
    }
});