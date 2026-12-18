import axios from 'axios';

export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
const http = axios.create({ baseURL: BASE, timeout: 20000 });

const KEY = 'bj_token';
export const token = {
  get: () => localStorage.getItem(KEY),
  set: (t) => localStorage.setItem(KEY, t),
  clear: () => localStorage.removeItem(KEY),
};

http.interceptors.request.use((c) => {
  const t = token.get();
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

// Semua error dijadikan Error dengan pesan yang siap ditampilkan ke pengguna
http.interceptors.response.use((r) => r, (e) => {
  const apiErr = e.response?.data?.error;
  const err = new Error(apiErr?.message
    || (e.code === 'ECONNABORTED' ? 'Server terlalu lama merespons. Coba lagi.'
      : 'Tidak bisa terhubung ke server. Periksa koneksi internetmu.'));
  err.code = apiErr?.code || 'NETWORK';
  err.status = e.response?.status;
  err.details = apiErr?.details;
  if (err.status === 401 && token.get()) token.clear(); // sesi habis
  return Promise.reject(err);
});

const data = (r) => r.data.data;
export const api = {
  menu: () => http.get('/menu').then(data),
  createMenu: (body) => http.post('/menu', body).then(data),
  updateMenu: (id, body) => http.patch(`/menu/${id}`, body).then(data),
  deleteMenu: (id) => http.delete(`/menu/${id}`),
  setAvailable: (id, available) => http.patch(`/menu/${id}`, { available }).then(data),

  putMenuImage: (id, blob) => http.put(`/menu/${id}/image`, blob, { headers: { 'Content-Type': 'image/jpeg' } }).then(data),
  deleteMenuImage: (id) => http.delete(`/menu/${id}/image`),

  createOrder: (body) => http.post('/orders', body).then(data),
  trackOrder: (trackingToken) => http.get(`/orders/track/${encodeURIComponent(trackingToken)}`).then(data),

  captcha: () => http.get('/auth/captcha').then(data),

login: (username, password, captchaId, captchaAnswer) =>
  http.post('/auth/login', {
    username,
    password,
    captchaId,
    captchaAnswer,
  }).then(data),
  orders: (params) => http.get('/orders', { params }).then(data),
  verifyPayment: (id, paymentMethod) => http.patch(`/orders/${id}/payment`, paymentMethod ? { paymentMethod } : {}).then(data),
  setStatus: (id, status) => http.patch(`/orders/${id}/status`, { status }).then(data),

  summary: (month) => http.get('/reports/summary', { params: month ? { month } : undefined }).then(data),
  dailySales: (from, to) => http.get('/reports/daily-sales', { params: { from, to } }).then(data),
  forecast: () => http.get('/reports/forecast').then(data),

  chat: (message, sessionId) => http.post('/chat', { message, sessionId: sessionId || undefined }).then(data),
  chatHistory: (sessionId) => http.get(`/chat/history/${encodeURIComponent(sessionId)}`).then(data),
};

export const menuImageUrl = (m) => `${BASE}/menu/${m.id}/image?v=${m.imageAt}`;
export const streamUrl = () => `${BASE}/orders/stream?token=${encodeURIComponent(token.get())}`;
