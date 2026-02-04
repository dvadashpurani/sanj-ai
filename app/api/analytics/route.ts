import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import ChatLog from '@/models/ChatLog';

export async function GET() {
    try {
        await dbConnect();

        // 1. Top Questions (Simple aggregation on identical strings for now)
        // In a real app with embeddings, we might cluster semantic similarity.
        const topQuestions = await ChatLog.aggregate([
            { $match: { role: 'user' } },
            { $group: { _id: "$content", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        // 2. Recent History
        const history = await ChatLog.find()
            .sort({ createdAt: -1 })
            .limit(50);

        return NextResponse.json({ topQuestions, history });
    } catch (error) {
        console.error("Analytics Error:", error);
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
    }
}
