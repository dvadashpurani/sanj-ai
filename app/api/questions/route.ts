import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Question from '@/models/Question';


// UPDATE (Edit Question/Answer)
export async function PUT(req: NextRequest) {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isAdmin = cookieStore.has('admin_session');

    if (!isAdmin) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await dbConnect();
    const body = await req.json();
    const { id, question, answer } = body;

    try {
        await Question.findByIdAndUpdate(id, { question, answer });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 500 });
    }
}

// DELETE (Remove Question)
export async function DELETE(req: NextRequest) {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isAdmin = cookieStore.has('admin_session');

    if (!isAdmin) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    try {
        await Question.findByIdAndDelete(id);
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 500 });
    }
}
