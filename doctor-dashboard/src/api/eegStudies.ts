import { apiGet } from './client';
import type { EEGStudy, StudiesResponse } from '../types';

export async function fetchEEGStudies(patientId: string): Promise<EEGStudy[]> {
  try {
    const response = await apiGet<StudiesResponse>(`/api/patients/${patientId}/eeg-studies`);
    return response.studies || [];
  } catch (error) {
    console.error('Failed to fetch EEG studies:', error);
    return [];
  }
}
