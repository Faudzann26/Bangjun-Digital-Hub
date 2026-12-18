import 'dotenv/config';

const need = (k) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabel environment ${k} wajib diisi (lihat .env.example).`);
  return v;
};
const env = (k, d = '') => process.env[k] || d;

export const config = {
  port: Number(env('PORT', 3000)),
  databaseUrl: need('DATABASE_URL'),
  jwtSecret: need('JWT_SECRET'),
  corsOrigins: env('CORS_ORIGINS', 'http://localhost:5173').split(',').map((s) => s.trim()),
  ownerWhatsapp: env('OWNER_WHATSAPP', '6282344654743'),
  genAi: { url: env('GENAI_API_URL'), key: env('GENAI_API_KEY') },
  ds: { url: env('DS_API_URL'), key: env('DS_API_KEY') },
  serviceApiKey: env('SERVICE_API_KEY'),
};

export const STATUSES = ['baru', 'diproses', 'siap', 'selesai'];
export const PAYMENT_STATUSES = ['pending', 'paid'];
export const PAYMENT_METHODS = ['cash', 'qris'];
export const SAUCES = ['Saos lada hitam', 'Barbeque', 'Sambal matah', 'Keju', 'Padang', 'Mentai',
  'Teriyaki', 'Gojuchang', 'Salted egg', 'Mayo', 'Saos kari'];
export const TZ = 'Asia/Makassar'; // WITA, zona waktu Samarinda
