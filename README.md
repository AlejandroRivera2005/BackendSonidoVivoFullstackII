## Backend Sonido Vivo

## Integrantes: Alejandro Rivera (grupo 3)

## Url Frontend
https://github.com/AlejandroRivera2005/FrontendSonidoVivoFullstackII

proyecto de Backend para la página de Sonido Vivo. Utiliza el Framework Node.js, PostgreSQL para la base de datos relacional, y el patrón arquitectónico es CSR (Controller - Service - Repository)


## Estructura del proyecto
```text
.
├── app.js
├── config
│   ├── db.js
│   └── jwt.js
├── controllers
│   ├── auth.controller.js
│   ├── contacto.controller.js
│   ├── pedido.controller.js
│   ├── producto.controller.js
│   ├── saludo.controller.js
│   └── usuario.controller.js
├── docs
│   ├── openapi.json
│   └── swagger.routes.js
├── dto
│   ├── auth.dto.js
│   ├── campos.dto.js
│   ├── contacto.dto.js
│   ├── pedido.dto.js
│   ├── producto.dto.js
│   └── usuario.dto.js
├── middlewares
│   ├── auth.middleware.js
│   ├── limite.middleware.js
│   └── manejo-errores.middleware.js
├── models
│   ├── pedido.model.js
│   ├── producto.model.js
│   └── usuario.model.js
├── repositories
│   ├── contacto.repository.js
│   ├── pedido.repository.js
│   ├── producto.repository.js
│   └── usuario.repository.js
├── routes
│   ├── auth.routes.js
│   ├── contacto.routes.js
│   ├── pedido.routes.js
│   ├── producto.routes.js
│   ├── saludo.routes.js
│   └── usuario.routes.js
├── services
│   ├── auth.service.js
│   ├── contacto.service.js
│   ├── pedido.service.js
│   ├── producto.service.js
│   └── usuario.service.js
└── utils
    ├── errores.js
    ├── hash.js
    ├── imagenProducto.js
    ├── jwt.js
    └── validaciones.js
```