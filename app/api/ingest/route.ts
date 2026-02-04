import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Question from '@/models/Question';
import mammoth from 'mammoth';
import { GoogleGenerativeAI } from '@google/generative-ai';


// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export async function POST(req: NextRequest) {
    console.log("--- Ingest Request Started ---");

    // Custom Auth Check
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isAdmin = cookieStore.has('admin_session');

    console.log(`[Auth Audit] Admin Session: ${isAdmin}`);

    if (!isAdmin) {
        return NextResponse.json({ error: 'Forbidden: Admins Only' }, { status: 403 });
    }

    try {
        await dbConnect();

        const formData = await req.formData();
        const file = formData.get('file') as File | null;
        const category = formData.get('category') as string || 'General';

        console.log(`Processing File: ${file?.name} | Size: ${file?.size} | Category: ${category}`);

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        if (file.name.endsWith('.doc')) {
            return NextResponse.json({
                error: 'Unsupported File Format',
                details: 'The legacy .doc format is not supported. Please save your file as .docx (Word Document) or .txt (Plain Text) and try again.'
            }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        let text = '';

        if (file.name.endsWith('.docx')) {
            const { value } = await mammoth.extractRawText({ buffer });
            text = value;
        } else {
            // Assume plain text for .txt or other extensions
            text = buffer.toString('utf8');
        }

        console.log(`Extracted Text Length: ${text.length} characters`);

        const chunks = text.split(/Q:/g).filter(c => c.trim().length > 0);
        console.log(`Found ${chunks.length} potential questions`);

        const questionsToInsert = [];
        const model = genAI.getGenerativeModel({ model: "text-embedding-004" });

        for (const chunk of chunks) {
            const parts = chunk.split(/A:/);
            if (parts.length < 2) continue;

            const questionText = parts[0].trim();
            const answerText = parts.slice(1).join('A:').trim();

            if (!questionText || !answerText) continue;

            const existing = await Question.findOne({ question: questionText });
            if (existing) {
                // optional: update category?
                continue;
            }

            // Generate Embedding
            // console.log(`Embedding: ${questionText.substring(0, 20)}...`);
            const result = await model.embedContent(questionText);
            const embedding = result.embedding.values;

            questionsToInsert.push({
                question: questionText,
                answer: answerText,
                embedding,
                category
            });
        }

        if (questionsToInsert.length > 0) {
            console.log(`Inserting ${questionsToInsert.length} new questions...`);
            await Question.insertMany(questionsToInsert);
        }

        console.log("--- Ingest Success ---");
        return NextResponse.json({ success: true, count: questionsToInsert.length });

    } catch (error) {
        console.error('CRITICAL INGEST ERROR:', error);
        return NextResponse.json({
            error: (error as Error).message || 'Internal Server Error',
            details: (error as Error).toString()
        }, { status: 500 });
    }
}
