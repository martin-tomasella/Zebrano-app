// Tipos de src/lib/dibujo.js
export type Pt = [number, number];
export interface Seccion { tipo: 'cajon' | 'puertas' | 'hueco' | 'abierto'; alto_mm: number; puertas?: number }
export interface ModDibujo { nombre?: string; familia?: string; ancho_mm: number; alto_mm: number; cantidad?: number; puertas?: number; cajones?: number; zocalo_mm?: number; pared?: string; secciones?: Seccion[] }
export interface Forma { tipo: 'polygon' | 'polyline'; points: string; fill?: string; stroke?: string; sw?: number; op?: number }
export function layoutPared(mods: ModDibujo[]): { cajas: { m: ModDibujo; x: number; y: number; w: number; h: number; alac?: boolean }[]; W: number; H: number };
export function homografia(pts: Pt[]): (u: number, v: number) => Pt;
export function formas(pts: Pt[], mods: ModDibujo[], iw: number): { formas: Forma[]; W: number; H: number };
export function contornos(pts: Pt[], mods: ModDibujo[]): string[];
export function desdeCaja(x0: number, y0: number, x1: number, y1: number, mods: ModDibujo[]): Pt[];
