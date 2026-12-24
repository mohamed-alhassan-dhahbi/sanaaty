export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080'
).replace(/\/+$/, '');

export const AI_SERVICE_URL = (
  process.env.EXPO_PUBLIC_AI_SERVICE_URL ?? 'http://localhost:3001'
).replace(/\/+$/, '');
