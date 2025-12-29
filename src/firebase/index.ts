'use client';

// Este archivo ahora solo sirve como un "barrel file" para exportar
// los componentes y hooks de Firebase de una manera organizada.
// La inicialización real ocurre en 'config.ts'.

export { getApp as initializeFirebase } from 'firebase/app'; // Mantenemos un alias por si se usa en otro lado

export * from './client-provider';
export * from './provider';
export * from './use-collection';
export * from './use-doc';
export * from './auth/use-user';
