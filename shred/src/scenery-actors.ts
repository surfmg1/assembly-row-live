// Living things and machines that move.
import * as THREE from 'three';
import type { ActorKind } from './level-types';
export interface Actor { object: THREE.Object3D; size: [number, number, number]; soft: boolean; update(state: 'idle' | 'walk' | 'run' | 'alarm', speed: number, time: number, dt: number): void }
export const ACTOR: Record<ActorKind, { size: [number, number, number]; soft: boolean }> = {
  skier: { size: [.9, 1.75, 1.7], soft: true }, boarder: { size: [.8, 1.75, 1.6], soft: true }, ped: { size: [.6, 1.75, .6], soft: true }, monkey: { size: [.5, .75, .8], soft: true }, bear: { size: [.95, 1.15, 1.9], soft: false }, deer: { size: [.55, 1.75, 1.9], soft: true }, yak: { size: [1.2, 1.8, 2.7], soft: false }, ibex: { size: [.6, 1.4, 1.5], soft: true }, fox: { size: [.35, .55, 1.2], soft: true }, raven: { size: [1.2, .4, .65], soft: true },
  drone: { size: [1.2, .45, 1.2], soft: true }, cleanerBot: { size: [.9, 1.3, 1.1], soft: false }, glider: { size: [7, 1, 5], soft: true }, hopper: { size: [1.1, 2.4, 2.4], soft: true }, snowcatDriving: { size: [4.6, 3.2, 8.6], soft: false }, rockfall: { size: [1.8, 1.7, 1.8], soft: false }, dog: { size: [.35, .85, 1.1], soft: true } };
