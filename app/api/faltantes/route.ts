import { NextResponse } from 'next/server';
import { getFaltantes } from '@/lib/googleSheets';

export async function GET() {
  try {
    const faltantes = await getFaltantes();
    return NextResponse.json(faltantes);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error desconocido' },
      { status: 500 }
    );
  }
}
