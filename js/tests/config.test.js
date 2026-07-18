import { describe, it, expect } from 'vitest';

import CONFIG_DEFAULT, { CONFIG, LOG_LEVELS } from '../config.js';
import { LOG_LEVELS as LOG_LEVELS_SRC } from '../constants.js';

describe('config module', () => {
    it('exports CONFIG both as named and default export', () => {
        expect(CONFIG_DEFAULT).toBe(CONFIG);
    });

    it('re-exports LOG_LEVELS from constants', () => {
        expect(LOG_LEVELS).toBe(LOG_LEVELS_SRC);
    });

    it('defines the padre / iframe identifiers', () => {
        expect(CONFIG.ID_PADRE).toBe('codigo-padre');
        expect(CONFIG.IFRAME_ID).toBe('padre');
    });

    it('describes the four hijo iframes with id and nombre', () => {
        const hijos = Object.values(CONFIG.HIJOS);
        expect(hijos).toHaveLength(4);
        for (const hijo of hijos) {
            expect(typeof hijo.id).toBe('string');
            expect(typeof hijo.nombre).toBe('string');
        }
        expect(CONFIG.HIJOS.CASA.id).toBe('hijo5-casa');
    });

    it('configures retry policy with exponential factor', () => {
        expect(CONFIG.REINTENTOS).toEqual({ maximos: 3, tiempoEspera: 1000, factor: 2 });
    });

    it('configures the message queue limits', () => {
        const cola = CONFIG.MENSAJERIA.COLA_PENDIENTES;
        expect(cola.MAXIMO).toBe(50);
        expect(cola.MAX_URGENTES).toBeLessThanOrEqual(cola.MAXIMO);
        expect(cola.MAX_EDAD_MS).toBe(24 * 60 * 60 * 1000);
    });

    it('centers the map on Valencia with valid zoom bounds', () => {
        expect(CONFIG.MAPA.CENTER).toEqual([39.4699, -0.3763]);
        expect(CONFIG.MAPA.MIN_ZOOM).toBeLessThanOrEqual(CONFIG.MAPA.ZOOM);
        expect(CONFIG.MAPA.ZOOM).toBeLessThanOrEqual(CONFIG.MAPA.MAX_ZOOM);
    });

    it('enables development mode + DEBUG log level when hostname is localhost (jsdom)', () => {
        // jsdom default location hostname is "localhost", so isDevelopmentMode() is true.
        expect(window.location.hostname).toBe('localhost');
        expect(CONFIG.DEBUG).toBe(true);
        expect(CONFIG.LOG_LEVEL).toBe(LOG_LEVELS.DEBUG);
    });

    it('publishes CONFIG on window for legacy access', () => {
        expect(window.Config).toBeDefined();
        expect(window.Config.CONFIG).toBe(CONFIG);
        expect(window.Config.LOG_LEVELS).toBe(LOG_LEVELS);
    });
});
