const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
    user: { type: String, required: true },
    type: { type: String, required: true }, // 'Dépôt Wave', 'Retrait'
    amount: { type: Number, required: true },
    status: { type: String, default: 'En attente' }, // 'En attente', 'Validé', 'Rejeté'
    file: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', TransactionSchema);
