import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IQuestion extends Document {
    question: string;
    answer: string;
    embedding: number[];
    category?: string;
    language: string;
    createdAt: Date;
}

const QuestionSchema: Schema = new Schema({
    question: { type: String, required: true },
    answer: { type: String, required: true },
    embedding: { type: [Number], required: true },
    category: { type: String, default: 'General' },
    language: { type: String, default: 'en' },
    createdAt: { type: Date, default: Date.now },
});

// Check if model exists to prevent overwrite on hot reload
const Question: Model<IQuestion> = mongoose.models.Question || mongoose.model<IQuestion>('Question', QuestionSchema);

export default Question;
