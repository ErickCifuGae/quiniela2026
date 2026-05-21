const URL_API = 'http://192.160.1.28:3000/api';

// Elementos visuales del HTML para alternar pantallas
const seccionLogin = document.getElementById('seccion-login');
const seccionRegistro = document.getElementById('seccion-registro');
document.getElementById('ir-a-registro').addEventListener('click', () => {
    seccionLogin.classList.add('oculto');
    seccionRegistro.classList.remove('oculto');
});
document.getElementById('ir-a-login').addEventListener('click', () => {
    seccionRegistro.classList.add('oculto');
    seccionLogin.classList.remove('oculto');
});

// --- ENVIAR DATOS DE REGISTRO ---
document.getElementById('form-registro').addEventListener('submit', async (e) => {
    e.preventDefault(); // Evita que la página se recargue

    const nombre = document.getElementById('reg-nombre').value;
    const cedula = document.getElementById('reg-cedula').value;
    const email = document.getElementById('reg-email').value;
    const telefono = document.getElementById('reg-telefono').value;
    const password = document.getElementById('reg-password').value;

    try {
        const respuesta = await fetch(`${URL_API}/registro`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, cedula, email, telefono, password })
        });

        const datos = await respuesta.json();

        if (respuesta.ok) {
            alert('¡Registro exitoso! Ya puedes iniciar sesión.');
            document.getElementById('form-registro').reset();
            document.getElementById('ir-a-login').click(); // Te regresa al login automáticamente
        } else {
            alert(datos.error);
        }
    } catch (error) {
        alert('Error de conexión con el servidor.');
    }
});

// --- ENVIAR DATOS DE LOGIN ---
document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const respuesta = await fetch(`${URL_API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const datos = await respuesta.json();

        if (respuesta.ok) {
            // Guardamos el token de seguridad en la memoria del navegador (localStorage)
            localStorage.setItem('token_quiniela', datos.token);
            localStorage.setItem('usuario_nombre', datos.usuario.nombre);
            
            alert(`¡Bienvenido, ${datos.usuario.nombre}!`);
            
            // Aquí lo mandaremos a la pantalla de la quiniela
            window.location.href = 'quiniela.html'; 
        } else {
            alert(datos.error);
        }
    } catch (error) {
        alert('Error de conexión con el servidor.');
    }
});