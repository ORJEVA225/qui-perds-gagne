const { Pool } = require('pg');

// Connexion à Supabase (PostgreSQL) via variable d'environnement ou URL directe
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgres://postgres:ton_mot_de_passe@db.ton_projet.supabase.co:5432/postgres',
    ssl: {
        rejectUnauthorized: false
    }
});

// Test de connexion et création des tables si elles n'existent pas
pool.connect(async (err, client, release) => {
    if (err) {
        console.error('❌ Erreur de connexion PostgreSQL (Supabase) :', err.stack);
        return;
    }
    console.log('✅ Connecté à PostgreSQL (Supabase) avec succès !');

    try {
        // Table Utilisateurs
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                pseudo VARCHAR(255) NOT NULL UNIQUE,
                tel VARCHAR(50) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                balance INT DEFAULT 0,
                isAdmin BOOLEAN DEFAULT FALSE
            )
        `);

        // Table Matchs
        await client.query(`
            CREATE TABLE IF NOT EXISTS matches (
                id SERIAL PRIMARY KEY,
                creator VARCHAR(255) NOT NULL,
                plateforme VARCHAR(100) NOT NULL,
                mise INT NOT NULL,
                gainNet INT NOT NULL,
                roomCode VARCHAR(100) NOT NULL,
                statut VARCHAR(50) DEFAULT 'En attente',
                opponent VARCHAR(255) DEFAULT NULL
            )
        `);

        // Table Transactions (Dépôts)
        await client.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                id SERIAL PRIMARY KEY,
                user_pseudo VARCHAR(255) NOT NULL,
                amount INT NOT NULL,
                file VARCHAR(255) NOT NULL,
                status VARCHAR(50) DEFAULT 'En attente'
            )
        `);

        console.log('✅ Tables PostgreSQL initialisées avec succès !');
    } catch (e) {
        console.error('❌ Erreur lors de la création des tables :', e);
    } finally {
        release();
    }
});

module.exports = pool;
