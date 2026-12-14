import type { HubState } from "@/lib/state";

export interface HubIO {
  persist: (state: HubState) => void;
  reconnect: () => void;
}

export interface HubEngine {
  applyRemote: (state: HubState) => void;
  setCal: (dayType: string | null, note: string) => void;
  setCalReconnect: () => void;
  setSync: (text: string) => void;
  busy: () => boolean;
  getState: () => HubState;
  destroy: () => void;
}

export function mountHub(root: HTMLElement, io: HubIO): HubEngine;
