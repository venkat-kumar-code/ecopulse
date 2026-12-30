import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  sub: string;
  email?: string;
}

export interface AuthedRequest extends Request {
  user?: AuthPayload;
}

export function getJwtSecret(): string | undefined {
  return process.env.JWT_SECRET;
}

export function signAuthToken(userId: string, email: string): string {
  const secret = getJwtSecret();
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ sub: userId, email }, secret, { expiresIn: '7d', issuer: 'ecopulse-api' });
}

export function authenticate(req: AuthedRequest, res: Response, next: NextFunction): void {
  const secret = getJwtSecret();
  if (!secret) {
    res.status(503).json({ error: 'Authentication is not configured on this server.' });
    return;
  }
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) {
    res.status(401).json({ error: 'Sign in to continue.' });
    return;
  }
  try {
    const decoded = jwt.verify(token, secret, { issuer: 'ecopulse-api' }) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const secret = getJwtSecret();
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (secret && token) {
    try {
      req.user = jwt.verify(token, secret, { issuer: 'ecopulse-api' }) as AuthPayload;
    } catch {
      // Ignore invalid token on optional routes
    }
  }
  next();
}
