/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
 */

'use client';

import React, { useState } from 'react';
import { Terminal, Copy, Check } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface ApiQuickstartSnippetProps {
  sampleKey: string;
  baseApiUrl: string;
  copied: boolean;
  onCopy: (text: string) => void;
}

export function ApiQuickstartSnippet({
  sampleKey,
  baseApiUrl,
  copied,
  onCopy,
}: ApiQuickstartSnippetProps) {
  const { translateText } = useTranslation();
  const [codeTab, setCodeTab] = useState<'curl' | 'js' | 'python' | 'php'>('curl');

  const snippets = {
    curl: `curl -X GET "${baseApiUrl}/products" \\
  -H "X-API-Key: ${sampleKey}" \\
  -H "Accept: application/json"`,
    js: `// Fetch products using CodeBridges Merchant API Key
const response = await fetch('${baseApiUrl}/products', {
  headers: {
    'X-API-Key': '${sampleKey}',
    'Accept': 'application/json'
  }
});
const products = await response.json();
console.log(products);`,
    python: `import requests

url = "${baseApiUrl}/products"
headers = {
    "X-API-Key": "${sampleKey}",
    "Accept": "application/json"
}

response = requests.get(url, headers=headers)
print(response.json())`,
    php: `<?php
$curl = curl_init();
curl_setopt_array($curl, [
    CURLOPT_URL => "${baseApiUrl}/products",
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "X-API-Key: ${sampleKey}",
        "Accept: application/json"
    ],
]);
$response = curl_exec($curl);
curl_close($curl);
echo $response;`,
  };

  return (
    <div className="relative overflow-hidden bg-slate-900 dark:bg-[#0B1120] text-white rounded-2xl border border-slate-800 p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.08)] space-y-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.16),transparent_58%)]" />
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Terminal className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black tracking-tight text-slate-50">
              {translateText('API Quickstart Integration Examples')}
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              {translateText('Authenticate any external request using the')}{' '}
              <code className="text-blue-400 font-mono">X-API-Key</code>{' '}
              {translateText('HTTP header.')}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 bg-slate-800/90 p-1 rounded-xl border border-slate-700/70 shrink-0 self-start sm:self-auto">
          {(['curl', 'js', 'python', 'php'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCodeTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase transition-all cursor-pointer ${
                codeTab === tab
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="relative bg-slate-950/90 p-4 sm:p-5 rounded-xl border border-slate-800/90 font-mono text-xs overflow-x-auto text-slate-300 custom-scrollbar">
        <button
          type="button"
          onClick={() => onCopy(snippets[codeTab])}
          className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span>{copied ? translateText('Copied!') : translateText('Copy Code')}</span>
        </button>
        <pre className="pr-24 leading-relaxed">{snippets[codeTab]}</pre>
      </div>
    </div>
  );
}
