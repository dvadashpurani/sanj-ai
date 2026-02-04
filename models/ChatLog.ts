import mongoose from 'mongoose';

const ChatLogSchema = new mongoose.Schema({
    userId: { type: String, required: false, index: true }, // Optional now as we might not have user IDs for guests
    role: { type: String, enum: ['user', 'bot'], required: true },
    content: { type: String, required: true },
    originalQuery: { type: String }, // For native language
    language: { type: String, default: 'en' },
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.models.ChatLog || mongoose.model('ChatLog', ChatLogSchema);
