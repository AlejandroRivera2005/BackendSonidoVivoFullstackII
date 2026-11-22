const express = require('express');
const cors = require('cors');
const saludoRoutes = require('./routes/saludo.routes');
const authRoutes = require('./routes/auth.routes');
const usuarioRoutes = require('./routes/usuario.routes');
const productoRoutes = require('./routes/producto.routes');
const pedidoRoutes = require('./routes/pedido.routes');
const manejarErrores = require('./middlewares/manejo-errores.middleware');
const swaggerRoutes = require('./docs/swagger.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', swaggerRoutes);
app.use('/api', saludoRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/pedidos', pedidoRoutes);

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(manejarErrores);

module.exports = app;