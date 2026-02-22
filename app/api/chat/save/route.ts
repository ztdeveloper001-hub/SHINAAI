import { NextResponse } from 'next/server';
import { readTable, writeTable, Message } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: Request) {
  try {
    const { message, response, userId } = await req.json();

    const chats = readTable<Message>('shina_chat');
    const newMessage: Message = {
      id: uuidv4(),
      userId: userId || 'anonymous',
      message,
      response,
      timestamp: new Date().toISOString(),
    };
    chats.push(newMessage);
    writeTable('shina_chat', chats);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save chat' }, { status: 500 });
  }
}
