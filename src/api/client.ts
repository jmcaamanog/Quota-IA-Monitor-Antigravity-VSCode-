import * as http from 'http';
import * as https from 'https';

const SERVICE_PATH = '/exa.language_server_pb.LanguageServerService/';
const REQUEST_BODY = '{}';
const REQUEST_TIMEOUT_MS = 4000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

export const QUOTA_METHODS = ['RetrieveUserQuotaSummary', 'GetUserStatus'] as const;

/**
 * Sends a local Connect JSON POST strictly to 127.0.0.1.
 * Self-signed TLS certificates are accepted exclusively for loopback requests.
 */
export function requestLocalQuota(
  scheme: 'http' | 'https',
  port: number,
  token: string,
  method: string
): Promise<unknown | null> {
  return new Promise(resolve => {
    const transport = scheme === 'https' ? https : http;
    const options: https.RequestOptions = {
      host: '127.0.0.1',
      port: Number(port),
      method: 'POST',
      path: `${SERVICE_PATH}${method}`,
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
        'x-antigravity-csrf-token': token,
        'X-Codeium-Csrf-Token': token,
        'Content-Length': Buffer.byteLength(REQUEST_BODY),
      },
    };

    if (scheme === 'https') {
      options.rejectUnauthorized = false;
    }

    let settled = false;
    const finish = (val: unknown | null): void => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };

    const req = transport.request(options, res => {
      res.setEncoding('utf8');
      let body = '';
      let size = 0;

      res.on('data', (chunk: string) => {
        size += Buffer.byteLength(chunk, 'utf8');
        if (size > MAX_RESPONSE_BYTES) {
          req.destroy();
          finish(null);
          return;
        }
        body += chunk;
      });

      res.on('end', () => {
        if (res.statusCode !== 200) return finish(null);
        try {
          finish(JSON.parse(body));
        } catch {
          finish(null);
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      finish(null);
    });
    req.on('error', () => finish(null));
    req.end(REQUEST_BODY);
  });
}
