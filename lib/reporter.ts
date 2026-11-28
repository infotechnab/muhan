import { BASE_API_URL } from '@/constants/ApiConfig';

// Phone + OTP sign-in for reporting, against the dashboard's /api/v1 login,
// register and validate endpoints (the same ones the conflict app used).

/** The dashboard's user status codes. */
export type MembershipStatus =
  | 'registered'
  | 'applied'
  | 'member'
  | 'suspended';

export interface Reporter {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  status: MembershipStatus;
}

export type ReporterErrorCode =
  | 'not_found'
  | 'exists'
  | 'wrong_code'
  | 'expired'
  | 'suspended'
  | 'too_many'
  | 'too_large'
  | 'invalid'
  | 'unauthorized'
  | 'network'
  | 'unknown';

export class ReporterError extends Error {
  constructor(
    public code: ReporterErrorCode,
    message?: string,
    /** For "invalid": the fields the server marked as wrong. */
    public fields: string[] = [],
    /** The server's own code for the error, when it sends one. */
    public serverCode: string | null = null,
  ) {
    super(message ?? code);
    this.name = 'ReporterError';
  }
}

/**
 * A Nepali mobile number as the dashboard stores it (98XXXXXXXX), or null.
 * Accepts spaces, dashes and a +977 / 977 / 0 prefix.
 */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/[\s()-]/g, '');
  if (digits.startsWith('+977')) digits = digits.slice(4);
  else if (digits.startsWith('977') && digits.length === 13)
    digits = digits.slice(3);
  else if (digits.startsWith('0') && digits.length === 11)
    digits = digits.slice(1);
  return /^9\d{9}$/.test(digits) ? digits : null;
}

const STATUS: Record<string, MembershipStatus> = {
  '0': 'registered',
  '3': 'applied',
  '1': 'member',
  '2': 'suspended',
};

function toReporter(id: unknown, user: any): Reporter {
  return {
    id: Number(id),
    firstName: typeof user?.first_name === 'string' ? user.first_name : '',
    lastName: typeof user?.last_name === 'string' ? user.last_name : '',
    phone: typeof user?.phone === 'string' ? user.phone : '',
    email: typeof user?.email === 'string' && user.email ? user.email : null,
    status: STATUS[String(user?.status)] ?? 'registered',
  };
}

function errorFrom(status: number, body: any): ReporterError {
  const error = codeFrom(status, body);
  if (typeof body?.code === 'string') error.serverCode = body.code;
  return error;
}

function codeFrom(status: number, body: any): ReporterError {
  const message = typeof body?.message === 'string' ? body.message : '';
  const text = message.toLowerCase();
  if (status === 429) return new ReporterError('too_many', message);
  if (status === 422) {
    const errors = body?.errors;
    const fields =
      errors && typeof errors === 'object' ? Object.keys(errors) : [];
    return new ReporterError('invalid', message, fields);
  }
  if (status === 401) return new ReporterError('unauthorized', message);
  if (status === 404) return new ReporterError('not_found', message);
  if (status === 409) return new ReporterError('exists', message);
  if (status === 413) return new ReporterError('too_large', message);
  if (text.includes('not found'))
    return new ReporterError('not_found', message);
  if (text.includes('already exists'))
    return new ReporterError('exists', message);
  if (text.includes('incorrect'))
    return new ReporterError('wrong_code', message);
  if (text.includes('expired')) return new ReporterError('expired', message);
  if (text.includes('suspended'))
    return new ReporterError('suspended', message);
  return new ReporterError('unknown', message);
}

/**
 * A call to the dashboard's /api/v1, with its errors as ReporterError. A
 * string body is sent as JSON; for FormData, fetch sets the multipart type.
 */
export async function request(path: string, init: RequestInit): Promise<any> {
  let response: Response;
  try {
    response = await fetch(`${BASE_API_URL}/${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(typeof init.body === 'string'
          ? { 'Content-Type': 'application/json' }
          : null),
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    throw new ReporterError('network', String(error));
  }
  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON.
  }
  if (!response.ok || body?.status === false) {
    throw errorFrom(response.status, body);
  }
  return body;
}

/** Sends a sign-in code by SMS to a registered number. */
export async function requestLoginCode(phone: string): Promise<void> {
  await request('login', { method: 'POST', body: JSON.stringify({ phone }) });
}

/** Creates the account and sends a code by SMS. */
export async function register(details: {
  firstName: string;
  lastName: string;
  phone: string;
}): Promise<void> {
  await request('register', {
    method: 'POST',
    body: JSON.stringify({
      first_name: details.firstName.trim(),
      last_name: details.lastName.trim(),
      phone: details.phone,
    }),
  });
}

/** Checks the SMS code and returns the reporting token. */
export async function verifyCode(
  phone: string,
  otp: string,
): Promise<{ token: string; reporter: Reporter }> {
  // Push notifications come in a later step; until then there's no device token.
  const body = await request('validate', {
    method: 'POST',
    body: JSON.stringify({ phone, otp, fcm_token: null }),
  });
  if (typeof body?.access_token !== 'string' || !body.access_token) {
    throw new ReporterError('unknown', 'No token in the response');
  }
  return {
    token: body.access_token,
    reporter: toReporter(body.user_id, body.user),
  };
}

/** The latest details, including membership status, for the signed-in reporter. */
export async function fetchReporter(
  id: number,
  headers: Record<string, string>,
): Promise<Reporter> {
  const body = await request(`user/${id}`, { method: 'GET', headers });
  return toReporter(id, body?.user);
}

/** Ends the reporting sign-in on the server (all of this person's devices). */
export async function logout(headers: Record<string, string>): Promise<void> {
  await request('logout', { method: 'POST', headers });
}

/** Asks for membership. Staff review it; the status becomes "applied". */
export async function applyForMembership(
  details: {
    provinceId: number;
    districtId: number;
    municipalityId: number;
    ward: string;
    tole: string;
    house: string;
    organization: string;
    position: string;
    email: string;
  },
  headers: Record<string, string>,
): Promise<void> {
  await request('apply_membership', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      event_province: details.provinceId,
      event_district: details.districtId,
      event_vdc: details.municipalityId,
      event_ward: Number(details.ward.trim()),
      event_tole: details.tole.trim(),
      event_house: details.house.trim(),
      organization: details.organization.trim(),
      position: details.position.trim(),
      email: details.email.trim() || null,
    }),
  });
}
