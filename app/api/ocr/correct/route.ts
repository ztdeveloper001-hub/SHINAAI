import { NextResponse } from 'next/server';
import { readTable, Line, writeTable, LineHistory } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pageId = searchParams.get('pageId');

  if (!pageId) {
    return NextResponse.json({ error: 'Missing pageId' }, { status: 400 });
  }

  const lines = readTable<Line>('lines').filter(l => l.pageId === pageId);
  return NextResponse.json(lines);
}

export async function POST(req: Request) {
  try {
    const { lineId, textCorrected, verified, diffs } = await req.json();

    if (!lineId) {
      return NextResponse.json({ error: 'Missing lineId' }, { status: 400 });
    }

    const lines = readTable<Line>('lines');
    const index = lines.findIndex(l => l.id === lineId);

    if (index === -1) {
      return NextResponse.json({ error: 'Line not found' }, { status: 404 });
    }

    const previousText = lines[index].textCorrected;
    const userId = req.headers.get('x-user-id') || 'anonymous';

    lines[index] = {
      ...lines[index],
      textCorrected: textCorrected !== undefined ? textCorrected : lines[index].textCorrected,
      verified: verified !== undefined ? verified : lines[index].verified,
      diffs: diffs !== undefined ? diffs : lines[index].diffs,
      lastEditedBy: userId,
      lastEditedAt: new Date().toISOString(),
    };

    writeTable('lines', lines);

    // Track history if text changed
    if (textCorrected !== undefined && textCorrected !== previousText) {
      const history = readTable<LineHistory>('line_history');
      history.push({
        id: uuidv4(),
        lineId,
        previousText,
        newText: textCorrected,
        editedBy: userId,
        editedAt: new Date().toISOString(),
      });
      writeTable('line_history', history);
    }

    return NextResponse.json(lines[index]);
  } catch (error) {
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}
