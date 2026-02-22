import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const dbPath = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ tables: {} });
    }

    const files = fs.readdirSync(dbPath);
    const tables: Record<string, any> = {};

    for (const file of files) {
      if (file.endsWith('.json')) {
        const tableName = file.replace('.json', '');
        const data = fs.readFileSync(path.join(dbPath, file), 'utf-8');
        tables[tableName] = JSON.parse(data);
      }
    }

    return NextResponse.json({ tables });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
