import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

/**
 * 舌诊 Azure API 转发代理
 *
 * 浏览器只调用本函数，不直接接触 Azure 密钥。
 * API Key/Secret 通过 Supabase Secrets 配置（TONGUE_API_KEY / TONGUE_API_SECRET），
 * 由本函数在服务端完成 HMAC-SHA256 签名后转发到 Azure。
 */

interface ProxyRequest {
  image_base64?: string;
  color_level?: number;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const AZURE_URL = 'https://shejian-gndyhxdwfmg3fxb3.eastasia-01.azurewebsites.net/predict_base64';

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256Hex(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function randomNonce(): string {
  return [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
}

serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const apiKey = Deno.env.get('TONGUE_API_KEY');
    const secret = Deno.env.get('TONGUE_API_SECRET');
    if (!apiKey || !secret) {
      return new Response(
        JSON.stringify({ error: '服务端未配置 TONGUE_API_KEY / TONGUE_API_SECRET' }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const payload: ProxyRequest = await req.json();
    if (!payload.image_base64) {
      return new Response(JSON.stringify({ error: 'Missing image_base64' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const body = JSON.stringify({
      image_base64: payload.image_base64,
      color_level: payload.color_level ?? 2,
    });

    // 服务端签名
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomNonce();
    const bodyHash = await sha256Hex(body);
    const stringToSign = ['POST', '/predict_base64', timestamp, nonce, bodyHash].join('\n');
    const signature = await hmacSha256Hex(secret, stringToSign);

    const azureResp = await fetch(AZURE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': apiKey,
        'X-Timestamp': timestamp,
        'X-Nonce': nonce,
        'X-Signature': signature,
      },
      body,
    });

    const text = await azureResp.text();
    return new Response(text, {
      status: azureResp.status,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
