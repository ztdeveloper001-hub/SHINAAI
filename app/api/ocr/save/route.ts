import { NextResponse } from 'next/server';
import { readTable, writeTable, Page, Line } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: Request) {
  try {
    const { result, documentId, pageNumber } = await req.json();

    if (!result || !documentId) {
      return NextResponse.json({ error: 'Missing result or documentId' }, { status: 400 });
    }

    // Save to DB
    const pageId = uuidv4();
    const pages = readTable<Page>('pages');
    const newPage: Page = {
      id: pageId,
      documentId,
      pageNumber: pageNumber || pages.filter(p => p.documentId === documentId).length + 1,
      imagePath: `page_${pageId}.jpg`,
    };
    pages.push(newPage);
    writeTable('pages', pages);

    const lines = readTable<Line>('lines');
    const newLines: Line[] = (result.lines || []).map((l: any) => ({
      id: uuidv4(),
      pageId,
      textOriginal: l.text,
      textCorrected: l.text,
      language: l.language,
      confidence: l.confidence_line || l.confidence || 0.5,
      confidence_line: l.confidence_line,
      confidence_words: l.words,
      confidence_chars: l.words?.flatMap((w: any) => w.characters),
      verified: false,
    }));
    lines.push(...newLines);
    writeTable('lines', lines);

    return NextResponse.json({ pageId, lines: newLines });
  } catch (error: any) {
    console.error("OCR Save Error:", error);
    return NextResponse.json({ error: error.message || 'Failed to save OCR results' }, { status: 500 });
  }
}
