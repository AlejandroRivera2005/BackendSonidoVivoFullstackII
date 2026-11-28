CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(15) NOT NULL DEFAULT 'cliente' CHECK (rol IN ('cliente', 'admin')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_unico ON usuarios (LOWER(email));

CREATE TABLE IF NOT EXISTS productos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  precio BIGINT NOT NULL CHECK (precio >= 0),
  categoria VARCHAR(80) NOT NULL,
  stock INTEGER NOT NULL CHECK (stock >= 0),
  descripcion TEXT NOT NULL,
  imagen VARCHAR(500) NOT NULL,
  precio_anterior BIGINT CHECK (precio_anterior >= 0),
  CONSTRAINT productos_precio_oferta_check CHECK (precio_anterior IS NULL OR precio_anterior > precio),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS producto_imagenes (
  id UUID PRIMARY KEY,
  producto_id INTEGER NOT NULL UNIQUE REFERENCES productos(id) ON DELETE CASCADE,
  mime VARCHAR(20) NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  contenido BYTEA NOT NULL CHECK (OCTET_LENGTH(contenido) BETWEEN 1 AND 2097152)
);

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  nombre VARCHAR(120) NOT NULL,
  total BIGINT NOT NULL CHECK (total >= 0),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  entrega VARCHAR(10) NOT NULL DEFAULT 'retiro' CHECK (entrega IN ('retiro', 'envio')),
  direccion VARCHAR(500),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT pedidos_entrega_direccion_check CHECK (
    (entrega = 'retiro' AND direccion IS NULL) OR
    (entrega = 'envio' AND direccion IS NOT NULL AND LENGTH(TRIM(direccion)) > 0)
  )
);
CREATE INDEX IF NOT EXISTS pedidos_usuario_id_idx ON pedidos (usuario_id);

CREATE TABLE IF NOT EXISTS pedido_detalles (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
  nombre_producto VARCHAR(120) NOT NULL,
  precio_unitario BIGINT NOT NULL CHECK (precio_unitario >= 0),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0)
);
CREATE INDEX IF NOT EXISTS pedido_detalles_pedido_idx ON pedido_detalles (pedido_id);
CREATE INDEX IF NOT EXISTS pedido_detalles_producto_idx ON pedido_detalles (producto_id);

CREATE TABLE IF NOT EXISTS contactos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  email VARCHAR(254) NOT NULL,
  mensaje VARCHAR(2000) NOT NULL CHECK (LENGTH(TRIM(mensaje)) > 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_operaciones (
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  clave VARCHAR(128) NOT NULL,
  huella VARCHAR(64) NOT NULL,
  resultado JSONB,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (usuario_id, clave)
);