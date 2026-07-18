import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

// Obtener __dirname equivalente en ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware para agregar headers de seguridad
app.use((req, res, next) => {
    // Configurar Permissions-Policy para permitir geolocalización y NO incluir 'unload'
    res.setHeader('Permissions-Policy', 'geolocation=(self), interest-cohort=()');
    
    // Agregar headers de seguridad adicionales
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    next();
});

// Middleware para servir archivos estáticos
// dotfiles: 'ignore' evita exponer archivos como .env, .git, etc.
app.use(express.static(path.join(__dirname, '../'), { dotfiles: 'ignore' }));

// Ruta principal para servir el archivo HTML principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../codigo-padre.html'));
});

// Endpoint para manejar mensajes centralizados
// Se limita el tamaño del cuerpo para mitigar abusos y se valida la entrada.
app.post('/mensajeria', express.json({ limit: '10kb' }), (req, res) => {
    const { tipoMensaje, datos } = req.body || {};

    // Validar la entrada del usuario antes de procesarla
    if (typeof tipoMensaje !== 'string' || tipoMensaje.trim() === '') {
        return res.status(400).json({
            exito: false,
            mensaje: 'El campo "tipoMensaje" es requerido y debe ser una cadena no vacía'
        });
    }
    if (datos !== undefined && (typeof datos !== 'object' || datos === null)) {
        return res.status(400).json({
            exito: false,
            mensaje: 'El campo "datos" debe ser un objeto'
        });
    }

    // Registrar el mensaje pasando los valores como argumentos separados para
    // evitar inyección en los logs a través de la entrada del usuario.
    console.log('[Mensajería] Tipo:', tipoMensaje, datos);

    // Respuesta genérica
    res.json({ exito: true, mensaje: 'Mensaje procesado correctamente' });
});

// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

// Exportar la app para posibles usos externos
export default app;
