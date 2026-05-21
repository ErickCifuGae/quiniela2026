const CODIGO_CORRECTO = "ADMIN2026"; // Cambia esto por tu código secreto

function verificarCodigoAdmin() {
    const inputCodigo = document.getElementById('codigo-admin').value;
    const pantallaBloqueo = document.getElementById('pantalla-bloqueo');
    const panelPrincipal = document.getElementById('panel-principal-admin');
    const mensajeError = document.getElementById('error-bloqueo');

    if (inputCodigo === CODIGO_CORRECTO) {
        // Código correcto: Desvanecer pantalla de bloqueo y mostrar el panel
        pantallaBloqueo.style.display = 'none';
        panelPrincipal.style.display = 'block';
        
        // Ejecutar la carga de los partidos de inmediato
        cargarPartidosAdmin();
    } else {
        // Código incorrecto
        mensajeError.style.display = 'block';
        document.getElementById('codigo-admin').value = '';
    }
}