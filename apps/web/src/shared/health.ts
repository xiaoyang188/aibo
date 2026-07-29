import type { ApiResponse } from '@aibo/shared-types';

export interface HealthData {
  status: string;
  uptime?: number;
  version?: string;
  checks?: {
    mysql?: { status: string; latencyMs?: number };
    redis?: { status: string; latencyMs?: number };
  };
}

export async function fetchHealth(): Promise<HealthData | null> {
  try {
    const res = await fetch('/api/v1/common/health');
    const json = (await res.json()) as ApiResponse<HealthData>;
    if (json.code !== 0) return null;
    return json.data;
  } catch {
    return null;
  }
}
