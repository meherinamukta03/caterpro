import { NextResponse } from 'next/server';

// Better Auth route wiring belongs here during the authentication implementation phase.
// This scaffold intentionally performs no authentication work.
export const dynamic = 'force-dynamic';

function notConfigured() {
  return NextResponse.json({ error: 'AUTH_NOT_CONFIGURED' }, { status: 501 });
}

export async function GET() {
  return notConfigured();
}

export async function POST() {
  return notConfigured();
}
