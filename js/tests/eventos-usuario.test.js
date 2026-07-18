import { describe, it, expect, vi, beforeEach } from 'vitest';

import {
    registrarEventoClic,
    registrarEventosClic,
    habilitarBoton,
    deshabilitarBoton,
    configurarBotones,
    registrarEventoClicGlobal,
    registrarEventosClicCentralizados,
} from '../eventos-usuario.js';

function crearBoton(id) {
    const boton = document.createElement('button');
    boton.id = id;
    document.body.appendChild(boton);
    return boton;
}

describe('eventos-usuario', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        delete window.__eventosClicRegistrados;
    });

    describe('registrarEventoClic', () => {
        it('runs the callback when the button is clicked', () => {
            const boton = crearBoton('b1');
            const cb = vi.fn();
            registrarEventoClic('b1', cb);
            boton.click();
            expect(cb).toHaveBeenCalledTimes(1);
        });

        it('does nothing when the button does not exist', () => {
            const cb = vi.fn();
            expect(() => registrarEventoClic('missing', cb)).not.toThrow();
            expect(cb).not.toHaveBeenCalled();
        });
    });

    describe('registrarEventosClic', () => {
        it('registers several button handlers at once', () => {
            const b1 = crearBoton('m1');
            const b2 = crearBoton('m2');
            const cb1 = vi.fn();
            const cb2 = vi.fn();
            registrarEventosClic([
                { botonId: 'm1', callback: cb1 },
                { botonId: 'm2', callback: cb2 },
            ]);
            b1.click();
            b2.click();
            expect(cb1).toHaveBeenCalledTimes(1);
            expect(cb2).toHaveBeenCalledTimes(1);
        });
    });

    describe('habilitarBoton / deshabilitarBoton', () => {
        it('toggles the disabled property', () => {
            const boton = crearBoton('t1');
            boton.disabled = true;
            habilitarBoton('t1');
            expect(boton.disabled).toBe(false);
            deshabilitarBoton('t1');
            expect(boton.disabled).toBe(true);
        });

        it('handles missing buttons gracefully', () => {
            expect(() => habilitarBoton('nope')).not.toThrow();
            expect(() => deshabilitarBoton('nope')).not.toThrow();
        });
    });

    describe('configurarBotones', () => {
        it('enables or disables buttons per configuration', () => {
            const a = crearBoton('cfg-a');
            const b = crearBoton('cfg-b');
            configurarBotones([
                { botonId: 'cfg-a', habilitar: true },
                { botonId: 'cfg-b', habilitar: false },
            ]);
            expect(a.disabled).toBe(false);
            expect(b.disabled).toBe(true);
        });
    });

    describe('registrarEventoClicGlobal', () => {
        it('registers the handler only once per button id', () => {
            const boton = crearBoton('g1');
            const cb = vi.fn();
            registrarEventoClicGlobal('g1', cb);
            registrarEventoClicGlobal('g1', cb); // duplicate ignored
            boton.click();
            expect(cb).toHaveBeenCalledTimes(1);
            expect(window.__eventosClicRegistrados.has('g1')).toBe(true);
        });

        it('registrarEventosClicCentralizados delegates to the global registrar', () => {
            const boton = crearBoton('gc1');
            const cb = vi.fn();
            registrarEventosClicCentralizados([{ botonId: 'gc1', callback: cb }]);
            boton.click();
            expect(cb).toHaveBeenCalledTimes(1);
            expect(window.__eventosClicRegistrados.has('gc1')).toBe(true);
        });
    });
});
