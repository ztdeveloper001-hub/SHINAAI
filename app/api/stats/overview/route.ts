import { NextResponse } from 'next/server';
import { readTable, Document, Page, Line } from '@/lib/db';

export async function GET() {
  const docs = readTable<Document>('documents');
  const pages = readTable<Page>('pages');
  const lines = readTable<Line>('lines');
  
  const verifiedLines = lines.filter(l => l.verified);
  const totalConfidence = lines.reduce((acc, l) => acc + l.confidence, 0);
  const avgConfidence = lines.length > 0 ? totalConfidence / lines.length : 0;
  
  // Accuracy rate: (verified lines / total lines) * 100
  const accuracyRate = lines.length > 0 ? (verifiedLines.length / lines.length) * 100 : 0;

  // Mock data for charts (in real app, group by date)
  const extractionOverTime = [
    { date: '2024-02-15', count: 120 },
    { date: '2024-02-16', count: 450 },
    { date: '2024-02-17', count: 300 },
    { date: '2024-02-18', count: 600 },
    { date: '2024-02-19', count: 800 },
    { date: '2024-02-20', count: 550 },
    { date: '2024-02-21', count: 900 },
  ];

  const languageDistribution = [
    { lang: 'Shina', count: lines.filter(l => l.language === 'shina').length },
    { lang: 'Urdu', count: lines.filter(l => l.language === 'urdu').length },
    { lang: 'Mixed', count: lines.filter(l => l.language === 'mixed').length },
  ];

  return NextResponse.json({
    total_documents: docs.length,
    total_pages: pages.length,
    total_lines: lines.length,
    verified_lines: verifiedLines.length,
    avg_confidence: avgConfidence,
    accuracy_rate: accuracyRate,
    charts: {
      extractionOverTime,
      languageDistribution
    }
  });
}
