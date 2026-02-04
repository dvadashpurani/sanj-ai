import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Question from '@/models/Question';

export async function GET() {
    try {
        await dbConnect();
        // Fetch only items marked as 'FAQ'
        // Limit to 20 for the sidebar to stay clean
        const faqs = await Question.find({ category: 'FAQ' })
            .select('question answer')
            .sort({ createdAt: -1 })
            .limit(20);

        return NextResponse.json(faqs);
    } catch (error) {
        console.error("FAQ Fetch Error details:", error);
        return NextResponse.json({ error: 'Failed to fetch FAQs', details: (error as Error).message }, { status: 500 });
    }
}
