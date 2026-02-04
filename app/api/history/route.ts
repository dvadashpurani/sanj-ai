import { NextResponse } from 'next/server';

export async function GET() {
    // History is disabled as Clerk was removed and we don't have a custom per-user history yet.
    return NextResponse.json([]);
}
