import { NextResponse } from 'next/server';
import { readTable, writeTable, Line, LineHistory } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function PUT(req: Request) {
  try {
    const { lineId, draftText, userId } = await req.json();
    
    const lines = readTable<Line>('lines');
    const index = lines.findIndex(l => l.id === lineId);
    
    if (index === -1) return NextResponse.json({ error: 'Line not found' }, { status: 404 });
    
    lines[index] = {
      ...lines[index],
      draftText,
      lastEditedBy: userId,
      lastEditedAt: new Date().toISOString(),
    };
    
    writeTable('lines', lines);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Autosave failed' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lineId = searchParams.get('lineId');
  
  if (!lineId) return NextResponse.json({ error: 'Missing lineId' }, { status: 400 });
  
  const history = readTable<LineHistory>('line_history').filter(h => h.lineId === lineId);
  return NextResponse.json(history);
}

export async function POST(req: Request) {
  try {
    const { lineId, previousText, newText, userId } = await req.json();
    
    const history = readTable<LineHistory>('line_history');
    const newEntry: LineHistory = {
      id: uuidv4(),
      lineId,
      previousText,
      newText,
      editedBy: userId,
      editedAt: new Date().toISOString(),
    };
    
    history.push(newEntry);
    writeTable('line_history', history);
    
    return NextResponse.json(newEntry);
  } catch (error) {
    return NextResponse.json({ error: 'History update failed' }, { status: 500 });
  }
}
