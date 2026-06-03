/** FEMS - Microservice base URLs from Vite environment variables */

export const API = {
  auth: import.meta.env.VITE_AUTH_URL || 'http://localhost:3001',
  user: import.meta.env.VITE_USER_URL || 'http://localhost:3002',
  extinguisher: import.meta.env.VITE_EXTINGUISHER_URL || 'http://localhost:3003',
  inspection: import.meta.env.VITE_INSPECTION_URL || 'http://localhost:3004',
  reporting: import.meta.env.VITE_REPORTING_URL || 'http://localhost:3005',
  notification: import.meta.env.VITE_NOTIFICATION_URL || 'http://localhost:3006',
};
