const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- AUTH ROUTES ---
app.post('/api/register', async (req, res) => {
    try {
        const { pseudo, tel, password } = req.body;
        
        // Vérifier si l'utilisateur existe déjà
        const existing = await db.query('SELECT * FROM users WHERE tel = $1 OR pseudo = $2', [tel, pseudo]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Ce pseudo ou numéro de téléphone existe déjà.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const ADMIN_TEL = '0767199510';
        const isAdmin = (pseudo.toLowerCase() === 'admin' || tel === ADMIN_TEL);
        
        await db.query('INSERT INTO users (pseudo, tel, password, balance, "isAdmin") VALUES ($1, $2, $3, $4, $5)', 
            [pseudo, tel, hashedPassword, 0, isAdmin]);

        res.status(201).json({ message: 'Compte créé avec succès !', user: { pseudo, balance: 0, isAdmin } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { tel, password } = req.body;
        const result = await db.query('SELECT * FROM users WHERE tel = $1', [tel]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur introuvable.' });

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: 'Mot de passe incorrect.' });

        res.json({ message: 'Connexion réussie', user: { pseudo: user.pseudo, balance: user.balance, isAdmin: user.isAdmin } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

// --- MATCHS ROUTES ---
app.get('/api/matches', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM matches WHERE statut = $1', ['En attente']);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.post('/api/matches', async (req, res) => {
    try {
        const { creator, plateforme, mise, gainNet, roomCode } = req.body;
        const userRes = await db.query('SELECT * FROM users WHERE pseudo = $1', [creator]);
        
        if (userRes.rows.length === 0 || userRes.rows[0].balance < mise) {
            return res.status(400).json({ error: 'Solde insuffisant pour créer ce défi.' });
        }

        const user = userRes.rows[0];
        const newBalance = user.balance - Number(mise);

        // Mettre à jour le solde
        await db.query('UPDATE users SET balance = $1 WHERE pseudo = $2', [newBalance, creator]);

        // Créer le match
        await db.query('INSERT INTO matches (creator, plateforme, mise, gainNet, roomCode, statut) VALUES ($1, $2, $3, $4, $5, $6)',
            [creator, plateforme, mise, gainNet, roomCode, 'En attente']);

        const createdMatch = await db.query('SELECT * FROM matches WHERE creator = $1 ORDER BY id DESC LIMIT 1', [creator]);

        res.status(201).json({ match: createdMatch.rows[0], newBalance });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.post('/api/matches/join', async (req, res) => {
    try {
        const { matchId, playerPseudo } = req.body;
        const matchRes = await db.query('SELECT * FROM matches WHERE id = $1 AND statut = $2', [matchId, 'En attente']);
        const userRes = await db.query('SELECT * FROM users WHERE pseudo = $1', [playerPseudo]);

        if (matchRes.rows.length === 0) return res.status(404).json({ error: 'Match indisponible.' });
        if (userRes.rows.length === 0 || userRes.rows[0].balance < matchRes.rows[0].mise) {
            return res.status(400).json({ error: 'Solde insuffisant.' });
        }

        const match = matchRes.rows[0];
        const user = userRes.rows[0];
        const newBalance = user.balance - match.mise;

        // Déduire la mise du joueur
        await db.query('UPDATE users SET balance = $1 WHERE pseudo = $2', [newBalance, playerPseudo]);

        // Mettre à jour le match
        await db.query('UPDATE matches SET opponent = $1, statut = $2 WHERE id = $3', [playerPseudo, 'En cours', matchId]);

        const updatedMatch = await db.query('SELECT * FROM matches WHERE id = $1', [matchId]);

        res.json({ message: 'Match rejoint !', match: updatedMatch.rows[0], newBalance });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

// --- TRANSACTIONS & ADMIN ROUTES ---
app.post('/api/deposit', async (req, res) => {
    try {
        const { user, amount, file } = req.body;
        await db.query('INSERT INTO transactions (user_pseudo, amount, file, status) VALUES ($1, $2, $3, $4)',
            [user, amount, file || 'recu.png', 'En attente']);
        res.status(201).json({ message: 'Preuve de dépôt envoyée à l\'admin.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.get('/api/admin/pending', async (req, res) => {
    try {
        const result = await db.query('SELECT id, user_pseudo as "user", amount, file, status FROM transactions WHERE status = $1', ['En attente']);
        res.json({ deposits: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.post('/api/admin/approve-deposit', async (req, res) => {
    try {
        const { txId } = req.body;
        const txRes = await db.query('SELECT * FROM transactions WHERE id = $1 AND status = $2', [txId, 'En attente']);
        if (txRes.rows.length === 0) return res.status(404).json({ error: 'Transaction introuvable.' });

        const tx = txRes.rows[0];

        // Valider la transaction
        await db.query('UPDATE transactions SET status = $1 WHERE id = $2', ['Validé', txId]);

        // Créditer le solde de l'utilisateur
        const userRes = await db.query('SELECT * FROM users WHERE pseudo = $1', [tx.user_pseudo]);
        if (userRes.rows.length > 0) {
            const newBalance = userRes.rows[0].balance + tx.amount;
            await db.query('UPDATE users SET balance = $1 WHERE pseudo = $2', [newBalance, tx.user_pseudo]);
        }

        res.json({ message: 'Dépôt validé avec succès !' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur.' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Serveur backend 'Qui Perd Gagne' avec Supabase (PostgreSQL) démarré sur http://localhost:${PORT}`);
});
