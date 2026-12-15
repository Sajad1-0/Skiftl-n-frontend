import type {
  ApiError,
  ApiSuccess,
  CreateJobProfileBody,
  PublicJobProfile,
  UpdateJobProfileBody,
} from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function listJobProfiles(params?: {
  includeArchived?: boolean;
}): Promise<PublicJobProfile[]> {
  const search = new URLSearchParams();
  if (params?.includeArchived) search.set('includeArchived', 'true');
  const qs = search.toString();

  const response = await apiFetch(`/job-profiles${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta jobbprofiler');
  }

  return json.data;
}

export async function createJobProfile(body: CreateJobProfileBody): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa jobbprofil');
  }

  return json.data;
}

export async function getJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta jobbprofil');
  }

  return json.data;
}

export async function updateJobProfile(
  id: string,
  body: UpdateJobProfileBody,
): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera jobbprofil');
  }

  return json.data;
}

export async function deleteJobProfile(id: string): Promise<void> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'DELETE',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort jobbprofil');
  }
}

export async function archiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}/archive`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte arkivera profil');
  }

  return json.data;
}

export async function unarchiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}/unarchive`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återställa profil');
  }

  return json.data;
}
