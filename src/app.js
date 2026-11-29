const express = require('express');
const cors = require('cors');

const saludoRoutes = require('./routes/saludo.routes');
const swaggerRoutes = require('./docs/swagger.routes');
const authRoutes = require('./routes/auth.routes');
const usuarioRoutes = require('./routes/usuario.routes');
const productoRoutes = require('./routes/producto.routes');
const pedidoRoutes = require('./routes/pedido.routes');
const contactoRoutes = require('./routes/contacto.routes');

const manejarErrores = require('./middlewares/manejo-errores.middleware');

const app = express();

if (process.env.TRUST_PROXY) {
  app.set('trust proxy', process.env.TRUST_PROXY);
}

const origenesPermitidos = (
  process.env.CORS_ORIGINS ||
  'http://32.194.33.233,http://32.194.33.233:80,http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(cors({
  origin(origen, callback) {
    if (!origen || origenesPermitidos.includes(origen)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key']
}));

app.use('/api/productos', productoRoutes);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ estado: 'ok' });
});

app.use('/api', saludoRoutes);
app.use('/api', swaggerRoutes);

app.use('/api/auth', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/contacto', contactoRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada'
  });
});

app.use(manejarErrores);

module.exports = app;