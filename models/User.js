const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    pseudo: { type: String, required: true, unique: true },
    tel: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0 },
    isAdmin: { type: Boolean, default: false }
});

module.exports = mongoose.model('User', UserSchema);
