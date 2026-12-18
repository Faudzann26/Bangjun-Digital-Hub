import app from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

const server = app.listen(config.port, () => console.log(`Bangjun API berjalan di port ${config.port}`));

// Render mengirim SIGTERM saat deploy ulang: selesaikan request berjalan, tutup koneksi database
function shutdown() {
  console.log('Menutup server…');
  setTimeout(() => process.exit(0), 5000).unref(); // koneksi SSE yang menggantung tidak boleh menahan
  server.close(async () => { await pool.end(); process.exit(0); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
