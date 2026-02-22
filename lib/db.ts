import fs from 'fs';
import path from 'path';

// Simple file-based database for the demo environment
// In a real production app, this would be PostgreSQL
const DB_PATH = path.join(process.cwd(), 'data');

if (!fs.existsSync(DB_PATH)) {
  fs.mkdirSync(DB_PATH);
}

const getFilePath = (table: string) => path.join(DB_PATH, `${table}.json`);

export const readTable = <T>(table: string): T[] => {
  const filePath = getFilePath(table);
  if (!fs.existsSync(filePath)) return [];
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
};

export const writeTable = <T>(table: string, data: T[]) => {
  const filePath = getFilePath(table);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  zmail: string; // username#zmail.com
  passwordHash: string;
  role: 'admin' | 'dev' | 'user';
  createdAt: string;
}

export interface Document {
  id: string;
  title: string;
  author: string;
  sourceFile: string;
  uploadDate: string;
  status: 'pending' | 'processing' | 'completed';
}

export interface Page {
  id: string;
  documentId: string;
  pageNumber: number;
  imagePath: string;
}

export interface Line {
  id: string;
  pageId: string;
  textOriginal: string;
  textCorrected: string;
  draftText?: string;
  language: 'shina' | 'urdu' | 'mixed';
  confidence: number;
  confidence_line?: number;
  confidence_words?: { text: string; confidence: number }[];
  confidence_chars?: { char: string; confidence: number }[];
  diffs?: { pos: number; ocr: string; corrected: string }[];
  verified: boolean;
  lastEditedBy?: string;
  lastEditedAt?: string;
}

export interface LineHistory {
  id: string;
  lineId: string;
  previousText: string;
  newText: string;
  editedBy: string;
  editedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  userId: string;
  message: string;
  response: string;
  timestamp: string;
}
