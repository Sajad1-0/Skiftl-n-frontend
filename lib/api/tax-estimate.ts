import type {
  ApiError,
  ApiSuccess,
  EstimateMonthlyBody,
  EstimateMonthlyResult,
  MunicipalitiesResponse,
} from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function listMunicipalities(year?: number): Promise<MunicipalitiesResponse> {
  const qs = year != null ? `?year=${year}` : '';
  const response = await apiFetch(`/tax/municipalities${qs}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<MunicipalitiesResponse> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta kommuner');
  }

  return json.data;
}

export async function estimateMonthlyNet(
  body: EstimateMonthlyBody,
): Promise<EstimateMonthlyResult> {
  const response = await apiFetch('/tax/estimate-monthly', {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<EstimateMonthlyResult> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte beräkna netto');
  }

  return json.data;
}
