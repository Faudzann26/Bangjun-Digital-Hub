import axios from 'axios';
import { AppError } from './middleware.js';

/** Panggil layanan tim lain (Gen AI / DS). Semua kegagalan jadi error terstruktur sesuai kontrak. */
export async function callUpstream(name, { url, key }, path, opts = {}) {
  if (!url) throw new AppError(503, `${name}_UNAVAILABLE`, 'Layanan ini belum tersambung.');
  try {
    const res = await axios({
      url: url.replace(/\/$/, '') + path,
      timeout: 15000,
      headers: key ? { 'X-API-Key': key } : {},
      ...opts,
    });
    return res.data;
  } catch (e) {
    if (e.code === 'ECONNABORTED' || e.code === 'ETIMEDOUT') {
      throw new AppError(504, `${name}_TIMEOUT`, 'Layanan terlalu lama merespons. Coba lagi sebentar lagi.');
    }
    if (e.response?.status === 422 || e.response?.status === 400) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Permintaan ditolak oleh layanan.');
    }
    throw new AppError(503, `${name}_UNAVAILABLE`, 'Layanan sedang tidak tersedia. Fitur pemesanan tetap bisa dipakai.');
  }
}
