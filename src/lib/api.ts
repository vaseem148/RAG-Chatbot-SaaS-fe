/** Talks to the Sanad API. Every problem comes back as an ApiError with a text that can be shown. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export async function api<T>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  return read<T>(await send(path, method, body));
}

export async function send(
  path: string,
  method: Method,
  body?: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError('OFFLINE', 'No connection to Sanad. Check your network and try again.', 0);
  }
  if (!response.ok) throw await problem(response);
  return response;
}

async function read<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function problem(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as {
    error?: { code: string; message: string; details?: Record<string, unknown> };
  } | null;
  const error = body?.error;
  // Without a JSON answer it was the proxy that spoke: the API is not running.
  if (!error)
    return new ApiError('DOWN', 'The Sanad API does not answer. Is it running?', response.status);
  return new ApiError(error.code, error.message, response.status, error.details);
}

/** Upload one file. fetch() cannot report how far an upload is, XMLHttpRequest can. */
export function upload(
  path: string,
  file: File,
  onProgress: (share: number) => void,
): Promise<{ no: number }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `/api${path}`);
    request.upload.onprogress = (event) =>
      event.lengthComputable && onProgress(event.loaded / event.total);
    request.onerror = () =>
      reject(new ApiError('OFFLINE', 'The upload was interrupted. Please try again.', 0));
    request.onload = () => {
      let body: { no?: number; error?: { code: string; message: string } } = {};
      try {
        body = JSON.parse(request.responseText) as typeof body;
      } catch {
        // handled below: there is no number and no error in it
      }
      if (request.status < 300 && body.no) resolve({ no: body.no });
      else
        reject(
          new ApiError(
            body.error?.code ?? 'DOWN',
            body.error?.message ?? 'The Sanad API does not answer. Is it running?',
            request.status,
          ),
        );
    };
    const form = new FormData();
    form.append('file', file);
    request.send(form);
  });
}

export const textOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

/** The answer has a file name of its own, so the page stays where it is. */
export function download(address: string) {
  const link = document.createElement('a');
  link.href = address;
  link.download = '';
  link.click();
}
