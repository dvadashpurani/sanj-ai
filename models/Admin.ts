import mongoose from 'mongoose';

const AdminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // In production, use bcrypt. For now, simple string match as requested.
});

export default mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
