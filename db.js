const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'qui_perds_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test de connexion et création des tables si elles n'existent pas
pool.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Erreur de connexion MySQL :', err.message);
        console.log('💡 Astuce : Assure-toi que MySQL est bien démarré dans ton panneau XAMPP !');
        return;
    }
    console.log('✅ Connecté à MySQL avec succès !');

    // Création de la base de données si elle n'existe pas
    connection.query("CREATE DATABASE IF NOT EXISTS qui_perds_db", (err) => {
        if (err) throw err;
        connection.changeUser({ database: 'qui_perds_db' }, (err) => {
            if (err) throw err;

            // Table Utilisateurs
            const createUsersTable = `
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    pseudo VARCHAR(255) NOT NULL UNIQUE,
                    tel VARCHAR(50) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    balance INT DEFAULT 0,
                    isAdmin BOOLEAN DEFAULT FALSE
                )
            `;
            connection.query(createUsersTable);

            // Table Matchs
            const createMatchesTable = `
                CREATE TABLE IF NOT EXISTS matches (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    creator VARCHAR(255) NOT NULL,
                    plateforme VARCHAR(100) NOT NULL,
                    mise INT NOT NULL,
                    gainNet INT NOT NULL,
                    roomCode VARCHAR(100) NOT NULL,
                    statut VARCHAR(50) DEFAULT 'En attente',
                    opponent VARCHAR(255) DEFAULT NULL
                )
            `;
            connection.query(createMatchesTable);

            // Table Transactions (Dépôts)
            const createTransactionsTable = `
                CREATE TABLE IF NOT EXISTS transactions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user VARCHAR(255) NOT NULL,
                    amount INT NOT NULL,
                    file VARCHAR(255) NOT NULL,
                    status VARCHAR(50) DEFAULT 'En attente'
                )
            `;
            connection.query(createTransactionsTable);

            console.log('✅ Tables MySQL initialisées avec succès !');
            connection.release();
        });
    });
});

module.exports = pool.promise();
