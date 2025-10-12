import jwt from 'jsonwebtoken';
import { findUserById } from './data';
import type { User } from './definitions';

const JWT_SECRET = process.env.JWT_SECRET || 'your-default-secret-key-for-development';

if (process.env.NODE_ENV === 'production' && JWT_SECRET === 'your-default-secret-key-for-development') {
  console.warn('WARNING: JWT_SECRET is not set in production environment. Using default secret key.');
}

export function signJwt(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyJwt(token: string): { sub: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { sub: string };
  } catch (error) {
    return null;
  }
}

export class AuthError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'AuthError';
  }
}

export async function requireAuth(request: Request): Promise<User> {
  // This is a simplified way to get cookies in App Router API routes
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) throw new AuthError();

  const token = cookieHeader.split(';').find(c => c.trim().startsWith('token='))?.split('=')[1];
  if (!token) throw new AuthError();

  const decoded = verifyJwt(token);
  if (!decoded) throw new AuthError('Invalid token');

  const user = await findUserById(decoded.sub);
  if (!user) throw new AuthError('User not found');
  
  // Return user without password hash
  const { passwordHash, ...userWithoutPassword } = user;
  return userWithoutPassword as User;
}
