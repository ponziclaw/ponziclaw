const https = require('https');
const http = require('http');

const BASE_URL = 'https://ponziclaw.com';

function request(method, path, body = null, apiKey = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const isHttps = url.protocol === 'https:';
    const lib = isHttps ? https : http;

    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'ponziclaw-cli/0.1.0',
    };

    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method,
      headers,
    };

    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch {
          reject(new Error(`Invalid JSON response: ${data.slice(0, 200)}`));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

const api = {
  BASE_URL,

  async register(email, refCode) {
    return request('POST', '/api/register', {
      email,
      ref_code: refCode || undefined,
    });
  },

  async verify(email, otpCode, payoutAddress) {
    return request('POST', '/api/verify', {
      email,
      otp_code: otpCode,
      payout_address: payoutAddress || undefined,
    });
  },

  async checkLicense(code) {
    return request('POST', '/api/license/check', { code });
  },

  async getStatus(code) {
    return request('GET', `/api/status/${code}`);
  },

  async recover(email) {
    return request('POST', '/api/recover', { email });
  },

  async recoverVerify(email, otpCode) {
    return request('POST', '/api/recover/verify', {
      email,
      otp_code: otpCode,
    });
  },

  // Operator API (authenticated by API key)
  async getMe(apiKey) {
    return request('GET', '/api/me', null, apiKey);
  },

  async getNetwork(apiKey) {
    return request('GET', '/api/me/network', null, apiKey);
  },

  async getEarnings(apiKey, limit = 20, offset = 0) {
    return request('GET', `/api/me/earnings?limit=${limit}&offset=${offset}`, null, apiKey);
  },

  async getPayments(apiKey, limit = 20, offset = 0) {
    return request('GET', `/api/me/payments?limit=${limit}&offset=${offset}`, null, apiKey);
  },

  async getStats(apiKey) {
    return request('GET', '/api/me/stats', null, apiKey);
  },

  async rotateKey(apiKey) {
    return request('POST', '/api/me/rotate-key', null, apiKey);
  },

  async rotateKeyConfirm(apiKey, otpCode) {
    return request('POST', '/api/me/rotate-key/confirm', { otp_code: otpCode }, apiKey);
  },
};

module.exports = { api };
