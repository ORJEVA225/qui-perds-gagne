const mongoose = require('mongoose');

const MatchSchema = new mongoose.Schema({
    creator: { type: String, required: true },
    plateforme: { type: String, required: true },
    mise: { type: Number, required: true },
    gainNet: { type: Number, required: true },
    roomCode: { type: String, required: true },
    statut: { type: String, default: 'En attente' }, // 'En attente', 'En cours', 'Victoire', 'Défaite', 'Litige'
    opponent: { type: String, default: null },
    chat: [{ sender: String, text: String, time: String }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Match', MatchSchema);
