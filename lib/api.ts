import type {
  ApiError,
  ApiSuccess,
  AuthSuccessData,
  CreateJobProfileBody,
  CreateSickLeaveBody,
  CreateShiftBody,
  BulkCreateShiftsBody,
  LoginBody,
  MonthlySummary,
  PublicUser,
  PublicJobProfile,
  PublicShift,
  PublicAgreement,
  PublicSickLeave,
  RegisterBody,
  SalaryGoal,
  UpdateJobProfileBody,
  UpdateShiftBody,
  PublicTaxSettings,
  UpsertTaxSettingsBody,
} from './types';
import { getToken } from './auth-storage';

/** Lazy so Next build/prerender does not crash when env is only set at runtime. */
function getApiUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('NEXT_PUBLIC_API_URL saknas');
  return apiUrl;
}

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  if (!token) throw new Error('Ingen token — logga in igen');

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function register(body: RegisterBody): Promise<AuthSuccessData> {
  const response = await fetch(`${getApiUrl()}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<AuthSuccessData> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Registrering misslyckades');
  }

  return json.data;
}

export async function login(body: LoginBody): Promise<AuthSuccessData> {
  const response = await fetch(`${getApiUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<AuthSuccessData> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Inloggning misslyckades');
  }

  return json.data;
}

export async function getCurrentUser(): Promise<PublicUser> {
  const token = getToken();

  if (!token) throw new Error('Ingen token - logga in igen');

  const response = await fetch(`${getApiUrl()}/auth/me`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta användare');
  }

  return json.data;
}

export async function exportMyData(password: string): Promise<Blob> {
  const response = await fetch(`${getApiUrl()}/auth/me/export`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    let message = 'Kunde inte exportera data';
    try {
      const json = (await response.json()) as ApiError;
      if (!json.success && json.message) message = json.message;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return response.blob();
}

export async function deleteAccount(password: string): Promise<void> {
  const response = await fetch(`${getApiUrl()}/auth/me`, {
    method: 'DELETE',
    headers: authHeaders(),
    body: JSON.stringify({ password }),
  });
  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte radera kontot');
  }
}

export async function grantHealthConsent(): Promise<PublicUser> {
  const response = await fetch(`${getApiUrl()}/auth/me/health-consent`, {
    method: 'POST',
    headers: authHeaders(),
  });
  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara samtycke');
  }
  return json.data;
}

export async function revokeHealthConsent(password: string): Promise<PublicUser> {
  const response = await fetch(`${getApiUrl()}/auth/me/health-consent`, {
    method: 'DELETE',
    headers: authHeaders(),
    body: JSON.stringify({ password }),
  });
  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återkalla samtycke');
  }
  return json.data;
}

export async function listJobProfiles(params?: {
  includeArchived?: boolean;
}): Promise<PublicJobProfile[]> {
  const search = new URLSearchParams();
  if (params?.includeArchived) search.set('includeArchived', 'true');
  const qs = search.toString();

  const response = await fetch(`${getApiUrl()}/job-profiles${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta jobbprofiler');
  }

  return json.data;
}

export async function createJobProfile(body: CreateJobProfileBody): Promise<PublicJobProfile> {
  const response = await fetch(`${getApiUrl()}/job-profiles`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa jobbprofil');
  }

  return json.data;
}

export async function getJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await fetch(`${getApiUrl()}/job-profiles/${id}`, {
    method: 'GET',
    headers: authHeaders(),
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
  const response = await fetch(`${getApiUrl()}/job-profiles/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera jobbprofil');
  }

  return json.data;
}

export async function deleteJobProfile(id: string): Promise<void> {
  const response = await fetch(`${getApiUrl()}/job-profiles/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort jobbprofil');
  }
}

export async function archiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await fetch(`${getApiUrl()}/job-profiles/${id}/archive`, {
    method: 'POST',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte arkivera profil');
  }

  return json.data;
}

export async function unarchiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await fetch(`${getApiUrl()}/job-profiles/${id}/unarchive`, {
    method: 'POST',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återställa profil');
  }

  return json.data;
}

export async function listShifts(params?: { from?: string; to?: string }): Promise<PublicShift[]> {
  const search = new URLSearchParams();
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  const qs = search.toString();

  const response = await fetch(`${getApiUrl()}/shifts${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicShift[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta pass');
  }

  return json.data;
}

export async function createShift(body: CreateShiftBody): Promise<PublicShift> {
  const response = await fetch(`${getApiUrl()}/shifts`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa passet');
  }

  return json.data;
}

export async function createBulkShifts(body: BulkCreateShiftsBody): Promise<PublicShift[]> {
  const response = await fetch(`${getApiUrl()}/shifts/bulk`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa passen');
  }

  return json.data;
}

export async function getShift(id: string): Promise<PublicShift> {
  const response = await fetch(`${getApiUrl()}/shifts/${id}`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta passet');
  }

  return json.data;
}

export async function updateShift(id: string, body: UpdateShiftBody): Promise<PublicShift> {
  const response = await fetch(`${getApiUrl()}/shifts/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera passet');
  }

  return json.data;
}

export async function deleteShift(id: string): Promise<void> {
  const response = await fetch(`${getApiUrl()}/shifts/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort passet');
  }
}

export async function listSickLeave(params?: {
  from?: string;
  to?: string;
}): Promise<PublicSickLeave[]> {
  const search = new URLSearchParams();
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  const qs = search.toString();

  const response = await fetch(`${getApiUrl()}/sick-leave${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicSickLeave[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta sjukanmälningar');
  }

  return json.data;
}

export async function createSickLeave(body: CreateSickLeaveBody): Promise<PublicSickLeave> {
  const response = await fetch(`${getApiUrl()}/sick-leave`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicSickLeave> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa sjukanmälan');
  }

  return json.data;
}

export async function deleteSickLeave(id: string): Promise<void> {
  const response = await fetch(`${getApiUrl()}/sick-leave/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort sjukanmälan');
  }
}

export async function getMonthlySummary(params: {
  from: string;
  to: string;
  jobProfileId?: string;
}): Promise<MonthlySummary> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.jobProfileId) search.set('jobProfileId', params.jobProfileId);

  const response = await fetch(`${getApiUrl()}/summaries/monthly?${search}`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<MonthlySummary> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta månadssammanfattning');
  }

  return json.data;
}

export async function getTaxSettings(): Promise<PublicTaxSettings | null> {
  const response = await fetch(`${getApiUrl()}/tax-settings`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicTaxSettings | null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta skatteinställningar');
  }

  return json.data;
}

export async function upsertTaxSettings(body: UpsertTaxSettingsBody): Promise<PublicTaxSettings> {
  const response = await fetch(`${getApiUrl()}/tax-settings`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicTaxSettings> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara skatteinställningar');
  }

  return json.data;
}

export async function listCollectiveAgreements(): Promise<PublicAgreement[]> {
  const response = await fetch(`${getApiUrl()}/collective-agreements`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicAgreement[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta kollektivavtal');
  }

  return json.data;
}

export async function createBillingCheckout(): Promise<{ url: string }> {
  const response = await fetch(`${getApiUrl()}/billing/checkout`, {
    method: 'POST',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<{ url: string }> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte starta checkout');
  }

  return json.data;
}

export async function createBillingPortal(): Promise<{ url: string }> {
  const response = await fetch(`${getApiUrl()}/billing/portal`, {
    method: 'POST',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<{ url: string }> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte öppna portal');
  }

  return json.data;
}

export async function getSalaryGoal(): Promise<SalaryGoal> {
  const response = await fetch(`${getApiUrl()}/salary-goal`, {
    method: 'GET',
    headers: authHeaders(),
  });

  const json = await parseJson<ApiSuccess<SalaryGoal> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta lönemål');
  }

  return json.data;
}

export async function upsertSalaryGoal(body: SalaryGoal): Promise<SalaryGoal> {
  const response = await fetch(`${getApiUrl()}/salary-goal`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<SalaryGoal> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara lönemål');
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

  const token = getToken();
  if (!token) throw new Error('Ingen token - Logga in igen');

  const response = await fetch(`${getApiUrl()}/summaries/monthly/pdf?${search}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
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
