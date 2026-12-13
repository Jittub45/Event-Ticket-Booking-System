import { RequestHandler } from 'express';

export const allowConfiguredOrigin: RequestHandler = (request, response, next) => {
  const allowedOrigin = process.env.CORS_ORIGIN?.trim();
  const origin = request.header('Origin');

  if (!allowedOrigin || !origin) {
    next();
    return;
  }

  if (origin !== allowedOrigin) {
    if (request.method === 'OPTIONS') {
      response.sendStatus(403);
      return;
    }
    next();
    return;
  }

  response.vary('Origin');
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (request.method === 'OPTIONS') {
    response.sendStatus(204);
    return;
  }
  next();
};
