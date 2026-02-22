import { NextResponse } from 'next/server';
import { readTable, Line, Document, Page } from '@/lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const format = searchParams.get('format') || 'json';
  const documentId = searchParams.get('documentId');

  let lines = readTable<Line>('lines');

  if (documentId) {
    const pages = readTable<Page>('pages').filter(p => p.documentId === documentId);
    const pageIds = pages.map(p => p.id);
    lines = lines.filter(l => pageIds.includes(l.pageId));
  }

  if (format === 'csv') {
    const header = 'id,pageId,textOriginal,textCorrected,language,confidence,verified\n';
    const rows = lines.map(l => 
      `"${l.id}","${l.pageId}","${l.textOriginal.replace(/"/g, '""')}","${l.textCorrected.replace(/"/g, '""')}","${l.language}",${l.confidence},${l.verified}`
    ).join('\n');
    
    return new Response(header + rows, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="shina_dataset_${Date.now()}.csv"`,
      },
    });
  }

  if (format === 'txt') {
    const content = lines.map(l => l.textCorrected).join('\n');
    return new Response(content, {
      headers: {
        'Content-Type': 'text/plain',
        'Content-Disposition': `attachment; filename="shina_text_${Date.now()}.txt"`,
      },
    });
  }

  return NextResponse.json(lines);
}
