const https = require('https');
const fs = require('fs');
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Conectar a MongoDB
app.use(cors());
app.use(express.json());

// Conectar a MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('Conectado a MongoDB'))
.catch(err => console.error('Error conectando a MongoDB:', err));

// Esquema de usuario
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        // Agregar validación de email
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
    },
    password: {
        type: String,
        required: true
    },
    isAdmin: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Modelo de Pedidos
const pedidoSchema = new mongoose.Schema({
    usuario: {
        id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        nombre: {
            type: String,
            required: true
        }
    },
    productos: [
        {
            id: Number,
            nombre: String,
            precio: Number,
            cantidad: Number,
            imagen: String
        }
    ],
    total: {
        type: Number,
        required: true
    },
    estado: {
        type: String,
        enum: ['pendiente', 'completado', 'cancelado'],
        default: 'pendiente'
    }
}, { timestamps: true });

const Pedido = mongoose.model('Pedido', pedidoSchema);

// Eliminar esta línea duplicada:
// const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Generate JWT Token
const generateToken = (user) => {
    return jwt.sign(
        { id: user._id, isAdmin: user.isAdmin },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
};

// Routes
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validación básica
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Todos los campos son requeridos' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'El usuario ya existe' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            name,
            email,
            password: hashedPassword
        });

        await user.save();

        // Generar token después del registro
        const token = generateToken(user);

        res.status(201).json({ 
            message: 'Usuario registrado exitosamente',
            token,
            userId: user._id,
            isAdmin: user.isAdmin
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email y contraseña son requeridos' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Credenciales inválidas' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Credenciales inválidas' });
        }

        const token = generateToken(user);

        res.json({ 
            message: 'Login exitoso', 
            token,
            userId: user._id,
            isAdmin: user.isAdmin,
            name: user.name
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
});

// Middleware de autenticación JWT
const authenticateJWT = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        
        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (err) {
                return res.status(403).json({ message: 'Token inválido o expirado' });
            }
            
            req.user = user;
            next();
        });
    } else {
        res.status(401).json({ message: 'No se proporcionó token de autenticación' });
    }
};

// Middleware para verificar admin
const checkAdmin = (req, res, next) => {
    if (req.user && req.user.isAdmin) {
        next();
    } else {
        res.status(403).json({ message: 'Acceso denegado. Se requieren privilegios de administrador' });
    }
};

// RUTA CORREGIDA: /api/admin/users
app.get('/api/admin/users', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        const users = await User.find({}, { password: 0 });
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error obteniendo usuarios' });
    }
});

app.delete('/api/admin/users/:id', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        // No permitir auto-eliminación
        if (req.params.id === req.user.id) {
            return res.status(400).json({ message: 'No puedes eliminarte a ti mismo' });
        }

        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'Usuario eliminado exitosamente' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error eliminando usuario' });
    }
});

app.put('/api/admin/users/:id', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        const { name, email, isAdmin } = req.body;
        
        // Validaciones básicas
        if (!name || !email) {
            return res.status(400).json({ message: 'Nombre y email son requeridos' });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { name, email, isAdmin },
            { new: true, select: '-password' }
        );
        
        res.json({ 
            message: 'Usuario actualizado exitosamente',
            user: updatedUser
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error actualizando usuario' });
    }
});

app.post('/api/admin/users', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        const { name, email, password, isAdmin } = req.body;
        
        // Validaciones
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Todos los campos son requeridos' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'El email ya está registrado' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            isAdmin: isAdmin || false
        });
        
        await newUser.save();
        
        res.status(201).json({ 
            message: 'Usuario creado exitosamente',
            user: {
                _id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                isAdmin: newUser.isAdmin,
                createdAt: newUser.createdAt
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creando usuario' });
    }
});

// Ruta para crear un nuevo pedido
app.post('/api/pedidos', authenticateJWT, async (req, res) => {
    try {
        const { productos, total } = req.body;
        
        if (!productos || !total) {
            return res.status(400).json({ message: 'Datos de pedido incompletos' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        const nuevoPedido = new Pedido({
            usuario: {
                id: user._id,
                nombre: user.name
            },
            productos,
            total
        });

        await nuevoPedido.save();
        
        res.status(201).json({ 
            message: 'Pedido creado exitosamente',
            pedido: nuevoPedido
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al crear el pedido' });
    }
});

// Ruta para obtener todos los pedidos (solo admin)
app.get('/api/admin/pedidos', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        const pedidos = await Pedido.find().sort({ createdAt: -1 });
        res.json(pedidos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener pedidos' });
    }
});

// Ruta para obtener pedidos de un usuario específico
app.get('/api/pedidos', authenticateJWT, async (req, res) => {
    try {
        const pedidos = await Pedido.find({ 'usuario.id': req.user.id }).sort({ createdAt: -1 });
        res.json(pedidos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener pedidos' });
    }
});

// Ruta para actualizar el estado de un pedido (solo admin)
app.put('/api/admin/pedidos/:id', authenticateJWT, checkAdmin, async (req, res) => {
    try {
        const { estado } = req.body;
        
        if (!estado) {
            return res.status(400).json({ message: 'Estado es requerido' });
        }

        const pedidoActualizado = await Pedido.findByIdAndUpdate(
            req.params.id,
            { estado },
            { new: true }
        );
        
        if (!pedidoActualizado) {
            return res.status(404).json({ message: 'Pedido no encontrado' });
        }
        
        res.json({ 
            message: 'Estado del pedido actualizado exitosamente',
            pedido: pedidoActualizado
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar el pedido' });
    }
});

// Configuración SSL
const options = {
  key: fs.readFileSync('localhost+1-key.pem'),
  cert: fs.readFileSync('localhost+1.pem')
};

// Iniciar servidor
https.createServer(options, app).listen(3001, () => {
  console.log('Servidor HTTPS corriendo en puerto 3001');
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'Error interno del servidor',
        ...(process.env.NODE_ENV === 'development' && { error: err.message })
    });
});

// Validación de contraseña
if (password.length < 8) {
    return res.status(400).json({ 
        message: 'La contraseña debe tener al menos 8 caracteres' 
    });
}