# Vinateria Web

Sistema web para gestión de vinatería desarrollado con React.js y Node.js.

## 🚀 Características

- **Frontend**: React.js con React Router DOM
- **Backend**: Node.js con Express.js
- **Base de Datos**: MongoDB con Mongoose
- **Autenticación**: JWT (JSON Web Tokens)
- **Seguridad**: bcryptjs para hash de contraseñas, reCAPTCHA
- **Roles**: Sistema de usuarios regulares y administradores

## 📋 Funcionalidades

### Usuario Regular
- Registro e inicio de sesión
- Visualización de catálogo de productos
- Carrito de compras
- Gestión de pedidos

### Administrador
- Panel de administración
- Gestión de usuarios
- Gestión de pedidos
- Control total del sistema

## 🛠️ Instalación

### Prerrequisitos
- Node.js (v14 o superior)
- MongoDB
- Git

### Configuración del Backend

1. Navega al directorio del backend:
```bash
cd backend
```

2. Instala las dependencias:
```bash
npm install
```

3. Configura las variables de entorno:
```bash
cp .env.example .env
```
Edita el archivo `.env` con tus configuraciones.

4. Inicia el servidor:
```bash
npm start
```

### Configuración del Frontend

1. Navega al directorio del frontend:
```bash
cd frontend
```

2. Instala las dependencias:
```bash
npm install
```

3. Configura las variables de entorno:
```bash
cp .env.example .env
```

4. Inicia la aplicación:
```bash
npm start
```

## 🏗️ Arquitectura

El proyecto sigue una arquitectura de 3 capas:

- **Capa de Presentación**: React.js
- **Capa de Lógica de Negocio**: Node.js/Express.js
- **Capa de Datos**: MongoDB

## 🔒 Seguridad

- Autenticación JWT
- Hash de contraseñas con bcryptjs
- Validación de entrada
- CORS configurado
- HTTPS en producción

## 📝 API Endpoints

### Autenticación
- `POST /api/register` - Registro de usuario
- `POST /api/login` - Inicio de sesión

### Usuarios (Admin)
- `GET /api/admin/users` - Listar usuarios
- `POST /api/admin/users` - Crear usuario
- `PUT /api/admin/users/:id` - Actualizar usuario
- `DELETE /api/admin/users/:id` - Eliminar usuario

### Pedidos
- `GET /api/pedidos` - Pedidos del usuario
- `POST /api/pedidos` - Crear pedido
- `GET /api/admin/pedidos` - Todos los pedidos (Admin)
- `PUT /api/admin/pedidos/:id` - Actualizar estado (Admin)

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

## 👥 Autores

- **Tu Nombre** - *Desarrollo inicial* - [TuUsuario](https://github.com/tuusuario)