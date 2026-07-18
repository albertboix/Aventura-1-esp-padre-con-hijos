import { describe, it, expect, beforeEach } from 'vitest';

import {
    validarCampoTexto,
    validarFormulario,
    validarCoordenadas,
    registrarValidacionesFormulario,
    centralizarValidacionFormularios,
} from '../validacion.js';

function crearInput(value) {
    const input = document.createElement('input');
    input.value = value;
    return input;
}

describe('validarCampoTexto', () => {
    it('returns true and clears validity when the value matches the regex', () => {
        const campo = crearInput('hola');
        expect(validarCampoTexto(campo, /^[a-z]+$/, 'solo letras')).toBe(true);
        expect(campo.validationMessage).toBe('');
    });

    it('returns false and sets a custom validity message on mismatch', () => {
        const campo = crearInput('123');
        expect(validarCampoTexto(campo, /^[a-z]+$/, 'solo letras')).toBe(false);
        expect(campo.validationMessage).toBe('solo letras');
    });

    it('returns false for non HTMLInputElement inputs', () => {
        expect(validarCampoTexto(null, /x/, 'err')).toBe(false);
        expect(validarCampoTexto({}, /x/, 'err')).toBe(false);
    });
});

describe('validarFormulario', () => {
    it('returns true only when every field passes', () => {
        const form = document.createElement('form');
        const validaciones = [
            { campo: crearInput('abc'), regex: /^[a-z]+$/, mensajeError: 'e1' },
            { campo: crearInput('99'), regex: /^\d+$/, mensajeError: 'e2' },
        ];
        expect(validarFormulario(form, validaciones)).toBe(true);
    });

    it('returns false when any field fails', () => {
        const form = document.createElement('form');
        const validaciones = [
            { campo: crearInput('abc'), regex: /^[a-z]+$/, mensajeError: 'e1' },
            { campo: crearInput('xx'), regex: /^\d+$/, mensajeError: 'e2' },
        ];
        expect(validarFormulario(form, validaciones)).toBe(false);
    });

    it('rejects invalid form elements and non-array rules', () => {
        expect(validarFormulario(null, [])).toBe(false);
        expect(validarFormulario(document.createElement('form'), 'no-array')).toBe(false);
    });
});

describe('validarCoordenadas', () => {
    it('accepts valid latitude/longitude pairs', () => {
        expect(validarCoordenadas({ lat: 39.47, lng: -0.37 })).toBe(true);
        expect(validarCoordenadas({ lat: -90, lng: 180 })).toBe(true);
    });

    it('throws when coordinates are not an object', () => {
        expect(() => validarCoordenadas(null)).toThrow(/deben ser un objeto/);
        expect(() => validarCoordenadas(42)).toThrow();
    });

    it('throws when lat or lng is missing', () => {
        expect(() => validarCoordenadas({ lat: 10 })).toThrow(/faltan propiedades/);
    });

    it('throws when latitude is out of range', () => {
        expect(() => validarCoordenadas({ lat: 91, lng: 0 })).toThrow(/latitud fuera de rango/);
        expect(() => validarCoordenadas({ lat: '10', lng: 0 })).toThrow(/latitud fuera de rango/);
    });

    it('throws when longitude is out of range', () => {
        expect(() => validarCoordenadas({ lat: 0, lng: 181 })).toThrow(/longitud fuera de rango/);
    });
});

describe('registrarValidacionesFormulario', () => {
    let form;
    beforeEach(() => {
        form = document.createElement('form');
        form.innerHTML = '<input id="nombre">';
    });

    it('attaches an input listener that validates on the fly', () => {
        const ok = registrarValidacionesFormulario(form, [
            { campoId: 'nombre', regex: /^[a-z]+$/, mensajeError: 'solo letras' },
        ]);
        expect(ok).toBe(true);

        const campo = form.querySelector('#nombre');
        campo.value = '123';
        campo.dispatchEvent(new Event('input'));
        expect(campo.validationMessage).toBe('solo letras');
    });

    it('returns true even if a referenced field is absent', () => {
        expect(
            registrarValidacionesFormulario(form, [
                { campoId: 'inexistente', regex: /x/, mensajeError: 'e' },
            ])
        ).toBe(true);
    });

    it('rejects invalid form elements and non-array rules', () => {
        expect(registrarValidacionesFormulario(null, [])).toBe(false);
        expect(registrarValidacionesFormulario(form, 'no')).toBe(false);
    });
});

describe('centralizarValidacionFormularios', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <form id="f1"><input id="c1"></form>
            <form id="f2"><input id="c2"></form>
        `;
    });

    it('registers validations for each form found in the DOM', () => {
        expect(() =>
            centralizarValidacionFormularios([
                { formularioId: 'f1', validaciones: [{ campoId: 'c1', regex: /x/, mensajeError: 'e' }] },
                { formularioId: 'f2', validaciones: [{ campoId: 'c2', regex: /x/, mensajeError: 'e' }] },
            ])
        ).not.toThrow();
    });

    it('skips duplicated form ids and missing forms without throwing', () => {
        expect(() =>
            centralizarValidacionFormularios([
                { formularioId: 'f1', validaciones: [] },
                { formularioId: 'f1', validaciones: [] },
                { formularioId: 'ausente', validaciones: [] },
            ])
        ).not.toThrow();
    });

    it('ignores a non-array argument', () => {
        expect(() => centralizarValidacionFormularios('nope')).not.toThrow();
    });
});
