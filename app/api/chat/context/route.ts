import { NextResponse } from 'next/server';
import { readTable, Line } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    // RAG: Retrieve relevant Shina knowledge
    const allLines = readTable<Line>('lines').filter(l => l.verified);
    
    // Simple keyword search for the demo
    const context = allLines
      .filter(l => message.toLowerCase().includes(l.textCorrected.toLowerCase()) || 
                   l.textCorrected.toLowerCase().includes(message.toLowerCase()))
      .slice(0, 10)
      .map(l => `[${l.language}] ${l.textCorrected}`)
      .join('\n');

    return NextResponse.json({ context });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch context' }, { status: 500 });
  }
}
