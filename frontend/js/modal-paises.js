// Diccionario con los datos de cada país (Jugadores, Foto y Copas mundiales)
const infoPaises = {
    'Canadá': {
        foto: '../img/equipos/canada.png', // Foto de ejemplo (puedes cambiarla por la real)
        copas: 0,
        jugadores: ['Alphonso Davies', 'Jonathan David', 'Cyle Larin', 'Tajon Buchanan', 'Stephen Eustáquio']
    },
    'Suiza': {
        foto: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?w=500',
        copas: 0,
        jugadores: ['Granit Xhaka', 'Xherdan Shaqiri', 'Yann Sommer', 'Manuel Akanji', 'Breel Embolo']
    },
    'Catar': {
        foto: 'https://images.unsplash.com/photo-1590059346083-d93540a85cb9?w=500',
        copas: 0,
        jugadores: ['Akram Afif', 'Almoez Ali', 'Hassan Al-Haydos', 'Boualem Khoukhi']
    },
    'Qatar': { // Duplicado por si tu BD usa Catar o Qatar
        foto: 'https://images.unsplash.com/photo-1590059346083-d93540a85cb9?w=500',
        copas: 0,
        jugadores: ['Akram Afif', 'Almoez Ali', 'Hassan Al-Haydos', 'Boualem Khoukhi']
    },
    'Bosnia y Herzegovina': {
        foto: 'https://images.unsplash.com/photo-1563293297-f050b1d3ef16?w=500',
        copas: 0,
        jugadores: ['Edin Džeko', 'Miralem Pjanić', 'Sead Kolašinac', 'Rade Krunić']
    },
    // Ejemplo de un país Campeón
    'Argentina': {
        foto: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500',
        copas: 3,
        jugadores: ['Lionel Messi', 'Emiliano Martínez', 'Rodrigo De Paul', 'Alexis Mac Allister', 'Julián Álvarez']
    },
    'Brasil': {
        foto: 'https://images.unsplash.com/photo-1518605333140-52a746c95429?w=500',
        copas: 5,
        jugadores: ['Neymar Jr', 'Vinicius Jr', 'Rodrygo', 'Casemiro', 'Marquinhos']
    }
};

// Inyectar el HTML del modal de forma automática al cargar el script
document.addEventListener('DOMContentLoaded', () => {
    const modalHTML = `
        <div id="modal-info-pais" class="modal-pais-overlay">
            <div class="modal-pais-contenido">
                <span class="modal-pais-cerrar">&times;</span>
                <div class="modal-pais-cabecera">
                    <h2 id="modal-pais-titulo">Nombre del País</h2>
                    <div id="modal-pais-copas" class="contenedor-copas"></div>
                </div>
                <img id="modal-pais-foto" src="" alt="Foto del equipo" class="modal-pais-img">
                <h3>P Jugadores Destacados</h3>
                <ul id="modal-pais-jugadores" class="lista-jugadores"></ul>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Configurar el evento de cerrar el modal
    const modal = document.getElementById('modal-info-pais');
    const btnCerrar = modal.querySelector('.modal-pais-cerrar');

    btnCerrar.addEventListener('click', () => modal.classList.remove('activo'));
    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('activo');
    });

    // Escuchar los clics en toda la página usando delegación de eventos
    // Escuchar los clics de forma nativa y segura
document.addEventListener('click', (e) => {
    const elementoTarget = e.target.closest('.team-name');
    
    if (elementoTarget) {
        e.preventDefault();
        const nombrePais = elementoTarget.textContent.trim();
        console.log("Detectado clic en país:", nombrePais); // Esto saldrá en la consola (F12)
        abrirModalPais(nombrePais);
    }
});
});

// Función para llenar los datos y mostrar el modal
function abrirModalPais(pais) {
    const datos = infoPaises[pais];
    const modal = document.getElementById('modal-info-pais');
    
    if (!datos) {
        console.warn(`No hay datos registrados para el país: ${pais}`);
        return; 
    }

    // Llenar título y foto
    document.getElementById('modal-pais-titulo').textContent = pais;
    document.getElementById('modal-pais-foto').src = datos.foto;

    // Gestionar Copas del Mundo
    const contenedorCopas = document.getElementById('modal-pais-copas');
    contenedorCopas.innerHTML = '';
    if (datos.copas > 0) {
        contenedorCopas.innerHTML = `🏆 <span>${datos.copas} Copas del Mundo</span>`;
        contenedorCopas.style.display = 'block';
    } else {
        contenedorCopas.style.display = 'none';
    }

    // Llenar lista de jugadores
    const listaJugadores = document.getElementById('modal-pais-jugadores');
    listaJugadores.innerHTML = '';
    datos.jugadores.forEach(jugador => {
        const li = document.createElement('li');
        li.textContent = jugador;
        listaJugadores.appendChild(li);
    });

    // Mostrar el modal agregando la clase activa
    modal.classList.add('activo');
}