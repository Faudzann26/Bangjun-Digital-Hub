-- Foto menu disimpan terpisah agar tidak hilang saat server hosting restart
CREATE TABLE IF NOT EXISTS menu_images (
  menu_id INTEGER PRIMARY KEY REFERENCES menu_items(id) ON DELETE CASCADE,
  data BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
