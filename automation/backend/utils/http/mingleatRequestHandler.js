import { mingleatBaseUrl, mingleatBearerToken } from '../../config/settings.js';
import { sendRequest } from './requestHandler.js';

function mingleatAuth() {
  const token = mingleatBearerToken();
  if (!token) {
    throw new Error('MINGLEAT_BEARER_TOKEN is not set in automation/backend/.env');
  }
  return token;
}

/**
 * Mingleat transport — Bearer auth against MINGLEAT_BASE_URL.
 */
export async function mingleatGet(path, options = {}) {
  const token = mingleatAuth();
  return sendRequest({
    method: 'GET',
    path,
    baseUrl: mingleatBaseUrl(),
    bearerToken: token,
    ...options
  });
}
