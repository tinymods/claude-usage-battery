export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Neighbors = { above: boolean; below: boolean }

declare module 'claude-code' {
  interface PluginState {
    'usage-band': { limits: Limit[]; neighbors: Neighbors }
  }
}
