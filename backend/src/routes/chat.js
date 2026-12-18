import { Router } from 'express';
import Joi from 'joi';
import { randomUUID } from 'node:crypto';
import { pool } from '../db.js';
import { config } from '../config.js';
import { ah, validate, AppError } from '../middleware.js';
import { callUpstream } from '../upstream.js';

const r = Router();
const schema = Joi.object({
  sessionId: Joi.string().uuid().allow(null),
  message: Joi.string().trim().min(1).max(300).required()
    .messages({ 'string.empty': 'Pesan tidak boleh kosong.', 'string.min': 'Pesan tidak boleh kosong.' }),
});
const historySchema = Joi.object({
  sessionId: Joi.string().uuid().required(),
});
const aiResponseSchema = Joi.object({
  intent: Joi.string().trim().allow('', null).default(null),
  confidence: Joi.number().min(0).max(1).allow(null).default(null),
  answer: Joi.string().allow('').default(''),
  escalate: Joi.boolean().default(false),
}).unknown(true);

// Mengambil riwayat percakapan pelanggan berdasarkan sessionId UUID
r.get('/history/:sessionId', validate(historySchema, 'params'), ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT message, intent, confidence, answer, escalated, created_at
     FROM chat_history WHERE session_id = $1 ORDER BY id ASC LIMIT 100`,
    [req.params.sessionId],
  );
  res.json({
    data: rows.map((row) => ({
      message: row.message,
      intent: row.intent,
      confidence: row.confidence,
      answer: row.answer,
      escalate: row.escalated,
      whatsappUrl: row.escalated ? `https://wa.me/${config.ownerWhatsapp}?text=${encodeURIComponent(`Keluhan: ${row.message}`)}` : null,
      createdAt: row.created_at,
    })),
  });
}));

// Frontend memanggil backend ini, bukan layanan Gen AI langsung (API key tetap tersembunyi).
r.post('/', validate(schema), ah(async (req, res) => {
  const sessionId = req.body.sessionId ?? randomUUID();
  const { message } = req.body;
  // Kontrak: POST {GENAI_API_URL}/chat {message} -> {intent, confidence, answer, escalate}
  const rawAi = await callUpstream('GENAI', config.genAi, '/chat', { method: 'POST', data: { message } });
  const { value: ai, error } = aiResponseSchema.validate(rawAi, { abortEarly: false });
  if (error || !rawAi || typeof rawAi !== 'object' || Array.isArray(rawAi)) {
    throw new AppError(503, 'GENAI_UNAVAILABLE', 'Respons layanan Gen AI tidak valid.');
  }
  const escalate = Boolean(ai.escalate);
  const confidence = typeof ai.confidence === 'number' ? ai.confidence : null;
  const reply = {
    sessionId,
    intent: ai.intent ?? null,
    confidence,
    answer: ai.answer ?? '',
    escalate,
    // Keluhan tidak dijawab LLM; frontend membuka tautan WhatsApp ke pemilik dengan teks terisi
    whatsappUrl: escalate ? `https://wa.me/${config.ownerWhatsapp}?text=${encodeURIComponent(`Keluhan: ${message}`)}` : null,
  };
  await pool.query(
    'INSERT INTO chat_history (session_id, message, intent, confidence, answer, escalated) VALUES ($1,$2,$3,$4,$5,$6)',
    [sessionId, message, reply.intent, confidence, reply.answer, escalate],
  );
  res.json({ data: reply });
}));

export default r;
