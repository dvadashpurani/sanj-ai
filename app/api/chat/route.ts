import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dbConnect from '@/lib/db';
import Question from '@/models/Question';
import ChatLog from '@/models/ChatLog';
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export async function POST(req: NextRequest) {
    try {
        await dbConnect();

        const { query, language = 'en' } = await req.json();
        // Updated to gemini-flash-latest (as 1.5-flash was 404)
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
        const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });

        let processedQuery = query;
        let originalLanguage = language;

        // 0. Translation Step (if not English)
        if (language && !language.startsWith('en')) {
            const translatePrompt = `Translate the following text to English. Return ONLY the translation, no extra text.\n\nText: ${query}`;
            const tResult = await model.generateContent(translatePrompt);
            processedQuery = tResult.response.text();
            console.log(`Translated [${language}] "${query}" -> [en] "${processedQuery}"`);
        }

        // 1. Generate Embedding for Query (English)
        const embeddingResult = await embeddingModel.embedContent(processedQuery);
        const queryEmbedding = embeddingResult.embedding.values;

        // 2. Vector Search (RAG)
        const similarDocs = await Question.aggregate([
            {
                $vectorSearch: {
                    index: "vector_index",
                    path: "embedding",
                    queryVector: queryEmbedding,
                    numCandidates: 100,
                    limit: 3
                }
            },
            {
                $project: {
                    _id: 0,
                    question: 1,
                    answer: 1,
                    score: { $meta: "vectorSearchScore" }
                }
            }
        ]);

        // 3. Construct Prompt
        console.log(`Vector search found ${similarDocs.length} similar docs`);

        const context = similarDocs.map(doc => `Q: ${doc.question}\nA: ${doc.answer}`).join("\n\n");
        const prompt = `
      You are a helpful AI assistant. Answer the user's question based ONLY on the following context.
      If the answer is not in the context, say "I don't have information about that in my knowledge base."
      
      Context:
      ${context}
      
      User Question: ${query}
    `;

        // 4. Generate Answer
        const result = await model.generateContent(prompt);
        const response = await result.response;
        let answer = response.text();

        // 5. Translation Step (Output back to Native)
        if (originalLanguage && !originalLanguage.startsWith('en')) {
            const translateBackPrompt = `Translate the following English text to ${originalLanguage}. Return ONLY the translation.\n\nText: ${answer}`;
            const tBackResult = await model.generateContent(translateBackPrompt);
            answer = tBackResult.response.text();
            console.log(`Translated Response [en] -> [${originalLanguage}]`);
        }

        // 6. Log Interaction asynchronously
        try {
            await ChatLog.create({
                role: 'user',
                content: processedQuery, // Store English version for SEARCH analytics
                originalQuery: query,    // Store original if different
                language: originalLanguage
            });
            await ChatLog.create({
                role: 'bot',
                content: answer,
                language: originalLanguage
            });
        } catch (logError) {
            console.error("Failed to log chat:", logError);
        }

        return NextResponse.json({ answer, sources: similarDocs });

    } catch (error) {
        console.error("Chat API Error:", error);
        return NextResponse.json({ error: (error as Error).message }, { status: 500 });
    }
}
