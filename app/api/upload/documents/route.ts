import { NextResponse } from 'next/server';
import { readTable, writeTable, Document } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: Request) {
  try {
    const { files, userId } = await req.json();

    if (!files || !Array.isArray(files)) {
      return NextResponse.json({ error: 'Invalid files array' }, { status: 400 });
    }

    const documents = readTable<Document>('documents');
    const results = [];

    for (const file of files) {
      const docId = uuidv4();
      const newDoc: Document = {
        id: docId,
        title: file.name,
        author: 'Unknown',
        sourceFile: file.name,
        uploadDate: new Date().toISOString(),
        status: 'pending',
      };
      documents.push(newDoc);
      results.push({
        id: docId,
        name: file.name,
        status: 'queued'
      });
    }

    writeTable('documents', documents);

    return NextResponse.json({ results });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
