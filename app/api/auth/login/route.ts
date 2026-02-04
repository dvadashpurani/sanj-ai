import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Admin from '@/models/Admin';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
    await dbConnect();
    const { username, password } = await req.json();

    const admin = await Admin.findOne({ username, password });

    if (!admin) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Set Session Cookie
    (await cookies()).set('admin_session', 'true', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        path: '/'
    });

    return NextResponse.json({ success: true });
}
