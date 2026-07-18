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
app.use(express.static(path.join(__dirname, '../')));

// Ruta principal para servir el archivo HTML principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../codigo-padre.html'));
});

// Endpoint para manejar mensajes centralizados
app.post('/mensajeria', express.json(), (req, res, next) => {
    try {
        const { tipoMensaje, datos } = req.body ?? {};

        // Validar la entrada y devolver un error explícito en lugar de fallar en silencio
        if (!tipoMensaje || typeof tipoMensaje !== 'string') {
            return res.status(400).json({
                exito: false,
                error: 'El campo "tipoMensaje" es obligatorio y debe ser una cadena.'
            });
        }

        // Lógica para manejar los mensajes
        console.log(`[Mensajería] Tipo: ${tipoMensaje}`, datos);

        // Respuesta genérica
        res.json({ exito: true, mensaje: 'Mensaje procesado correctamente' });
    } catch (error) {
        // Propagar el error al middleware de manejo de errores
        next(error);
    }
});

// Middleware para el manejo de JSON mal formado y otros errores no controlados
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error('[Servidor] Error no controlado:', err);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ exito: false, error: 'JSON mal formado en la solicitud.' });
    }

    res.status(500).json({ exito: false, error: 'Error interno del servidor.' });
});

// Iniciar el servidor
const servidor = app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

// Propagar los errores de arranque (por ejemplo, puerto en uso) en lugar de ignorarlos
servidor.on('error', (error) => {
    console.error(`[Servidor] No se pudo iniciar en el puerto ${PORT}:`, error);
    process.exitCode = 1;
});

// Exportar la app para posibles usos externos
export default app;
