const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Tu usuario de MySQL (por defecto suele ser root)
    password: '', // ¡Cámbialo por tu contraseña!
    database: 'nuestra_quiniela',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Probamos la conexión inmediatamente
pool.getConnection()
    .then(connection => {
        console.log('✅ Conectado a la base de datos MySQL de forma exitosa.');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Error conectando a la base de datos:', err.message);
    });

module.exports = pool;