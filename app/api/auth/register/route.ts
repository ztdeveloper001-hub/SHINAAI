import { NextResponse } from 'next/server';
import { readTable, writeTable, User } from '@/lib/db';
import { hashPassword, formatZMail, generateToken } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: Request) {
  try {
    const { firstName, lastName, username, password } = await req.json();

    if (!firstName || !lastName || !username || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const zmail = formatZMail(username);
    const users = readTable<User>('users');

    if (users.find(u => u.zmail === zmail)) {
      return NextResponse.json({ error: 'ZMail already exists' }, { status: 400 });
    }

    const newUser: User = {
      id: uuidv4(),
      firstName,
      lastName,
      zmail,
      passwordHash: await hashPassword(password),
      role: users.length === 0 ? 'admin' : 'user', // First user is admin
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    writeTable('users', users);

    const token = generateToken({ id: newUser.id, zmail: newUser.zmail, role: newUser.role });

    return NextResponse.json({ token, user: { firstName, lastName, zmail, role: newUser.role } });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
