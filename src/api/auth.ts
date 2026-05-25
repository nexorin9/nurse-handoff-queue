import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// Rate limiting middleware
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// API Key authentication middleware
export function apiKeyAuth(req: Request, res: Response, next: NextFunction): void {
  const apiKey = req.headers['x-api-key'] as string | undefined;
  const expectedKey = process.env.API_KEY;

  // If no API_KEY is configured, skip authentication
  if (!expectedKey) {
    next();
    return;
  }

  // If no API key provided in request
  if (!apiKey) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'API key is required. Please provide X-API-Key header.',
    });
    return;
  }

  // Check if API key matches
  if (apiKey !== expectedKey) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid API key.',
    });
    return;
  }

  next();
}