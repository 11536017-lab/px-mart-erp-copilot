import { NextResponse } from 'next/server';
import { getHrStore } from '@/lib/hr-store';

export async function GET() {
  const store = getHrStore();
  return NextResponse.json(store);
}
