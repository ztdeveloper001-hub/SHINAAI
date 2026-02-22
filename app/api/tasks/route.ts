import { NextResponse } from 'next/server';
import { readTable, writeTable, Task } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');
  
  let tasks = readTable<Task>('tasks');
  if (userId) {
    tasks = tasks.filter(t => t.userId === userId);
  }
  
  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  try {
    const { userId, title, description, status, priority, dueDate } = await req.json();
    
    const newTask: Task = {
      id: uuidv4(),
      userId,
      title,
      description,
      status: status || 'todo',
      priority: priority || 'medium',
      dueDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    const tasks = readTable<Task>('tasks');
    tasks.push(newTask);
    writeTable('tasks', tasks);
    
    return NextResponse.json(newTask);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const { id, ...updates } = await req.json();
    const tasks = readTable<Task>('tasks');
    const index = tasks.findIndex(t => t.id === id);
    
    if (index === -1) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    
    tasks[index] = {
      ...tasks[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    writeTable('tasks', tasks);
    return NextResponse.json(tasks[index]);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  
  const tasks = readTable<Task>('tasks');
  const filtered = tasks.filter(t => t.id !== id);
  writeTable('tasks', filtered);
  
  return NextResponse.json({ success: true });
}
