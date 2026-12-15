import type { ApiError, ApiSuccess, MonthlySummary } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function getMonthlySummary(params: {
  from: string;
  to: string;
  jobProfileId?: string;
}): Promise<MonthlySummary> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.jobProfileId) search.set('jobProfileId', params.jobProfileId);

  const response = await apiFetch(`/summaries/monthly?${search}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<MonthlySummary> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta månadssammanfattning');
  }

  return json.data;
}

export async function downloadMonthlySummaryPdf(params: {
  from: string;
  to: string;
  jobProfileId?: string;
}): Promise<Blob> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.jobProfileId) search.set('jobProfileId', params.jobProfileId);

  const response = await apiFetch(`/summaries/monthly/pdf?${search}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  if (!response.ok) {
    let message = 'kunde inte hämta PDF';
    try {
      const json = (await response.json()) as ApiError;
      if (!json.success && json.message) message = json.message;
    } catch {
      // Ignore
    }
    throw new Error(message);
  }

  return response.blob();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
