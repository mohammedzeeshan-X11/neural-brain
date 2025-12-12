import { apiGet } from './client';
import type { Alert, AlertsResponse } from '../types';

export async function fetchAlerts(patientId?: string): Promise<Alert[]> {
  try {
    const path = patientId ? `/api/alerts?patientId=${patientId}` : '/api/alerts';
    const response = await apiGet<AlertsResponse>(path);
    return response.alerts || [];
  } catch (error) {
    console.error('Failed to fetch alerts:', error);
    return [];
  }
}
