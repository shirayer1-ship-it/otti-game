import { useSyncExternalStore } from 'react';

export type Screen = 'splash' | 'profiles' | 'create' | 'map' | 'station' | 'house' | 'arcade' | 'parents' | 'certificate';
export interface NavState { screen: Screen; station?: number; from?: { x: number; y: number }; activity?: string; arcadeGame?: string }

let nav: NavState = { screen: 'splash' };
const ls = new Set<() => void>();
export function go(screen: Screen, extra: Omit<NavState, 'screen'> = {}) {
  nav = { screen, ...extra };
  ls.forEach((l) => l());
}
export const getNav = () => nav;
export function useNav() {
  return useSyncExternalStore((l) => { ls.add(l); return () => { ls.delete(l); }; }, () => nav);
}
