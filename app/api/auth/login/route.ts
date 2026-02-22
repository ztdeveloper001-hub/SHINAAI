import { NextResponse } from 'next/server';
import { readTable, User } from '@/lib/db';
import { comparePassword, generateToken } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { zmail, password } = await req.json();

    if (!zmail || !password) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const users = readTable<User>('users');
    const user = users.find(u => u.zmail === zmail);

    if (!user || !(await comparePassword(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = generateToken({ id: user.id, zmail: user.zmail, role: user.role });

    return NextResponse.json({ 
      token, 
      user: { 
        firstName: user.firstName, 
        lastName: user.lastName, 
        zmail: user.zmail, 
        role: user.role 
      } 
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
