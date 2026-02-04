import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
    const isLoggedIn = (await cookies()).has('admin_session');
    return NextResponse.json({ isLoggedIn });
}
