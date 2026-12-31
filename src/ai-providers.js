function trimSlash(value) {
  return String(value || '').replace(/\/+$/, '');
}
function parseJsonText(text) {
  const clean = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(clean); } catch {}
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(clean.slice(start, end + 1));
  throw new Error('Risposta JSON non valida');
}
async function readStream(response, extract, onChunk) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const piece = extract(line.trim());
      if (piece) {
        full += piece;
        onChunk?.(piece, full);
      }
    }
  }
  if (buffer.trim()) {
    const piece = extract(buffer.trim());
    if (piece) { full += piece; onChunk?.(piece, full); }
  }
  return full;
}

export async function listModels(provider, settings, keys) {
  if (provider === 'ollama') {
    const res = await fetch(`${trimSlash(settings.ollamaUrl)}/api/tags`);
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    return (data.models || []).map(m => m.name).filter(Boolean);
  }
  if (provider === 'openai') {
    if (!keys.openai) throw new Error('Inserisci prima la API key OpenAI');
    const res = await fetch(`${trimSlash(settings.openaiBaseUrl)}/models`, {
      headers: { Authorization: `Bearer ${keys.openai}` },
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const data = await res.json();
    return (data.data || []).map(m => m.id).filter(Boolean).sort();
  }
  if (provider === 'anthropic') {
    if (!keys.anthropic) throw new Error('Inserisci prima la API key Anthropic');
    const res = await fetch(`${trimSlash(settings.anthropicBaseUrl)}/models`, {
      headers: {
        'x-api-key': keys.anthropic,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
    const data = await res.json();
    return (data.data || []).map(m => m.id).filter(Boolean).sort();
  }
  throw new Error('Provider non supportato');
}

export async function askProvider(provider, settings, keys, options) {
  const { prompt, system = null, json = false, stream = false, onChunk = null, signal = null } = options;
  const model = settings.models[provider];
  if (!model) throw new Error('Seleziona un modello nelle impostazioni');
  const finalPrompt = json ? `${prompt}\nRispondi esclusivamente con JSON valido, senza markdown.` : prompt;

  if (provider === 'ollama') {
    const res = await fetch(`${trimSlash(settings.ollamaUrl)}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt: finalPrompt, system: system || undefined, stream, format: json ? 'json' : undefined }),
      signal,
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    if (stream) {
      return readStream(res, line => {
        try { return JSON.parse(line).response || ''; } catch { return ''; }
      }, onChunk);
    }
    const data = await res.json();
    return json ? parseJsonText(data.response) : data.response;
  }

  if (provider === 'openai') {
    if (!keys.openai) throw new Error('API key OpenAI mancante');
    const res = await fetch(`${trimSlash(settings.openaiBaseUrl)}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${keys.openai}` },
      body: JSON.stringify({
        model,
        stream,
        response_format: json ? { type: 'json_object' } : undefined,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: finalPrompt },
        ],
      }),
      signal,
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}: ${await res.text()}`);
    if (stream) {
      return readStream(res, line => {
        if (!line.startsWith('data:')) return '';
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') return '';
        try { return JSON.parse(data).choices?.[0]?.delta?.content || ''; } catch { return ''; }
      }, onChunk);
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '';
    return json ? parseJsonText(text) : text;
  }

  if (provider === 'anthropic') {
    if (!keys.anthropic) throw new Error('API key Anthropic mancante');
    const res = await fetch(`${trimSlash(settings.anthropicBaseUrl)}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': keys.anthropic,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        stream,
        system: system || undefined,
        messages: [{ role: 'user', content: finalPrompt }],
      }),
      signal,
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}: ${await res.text()}`);
    if (stream) {
      return readStream(res, line => {
        if (!line.startsWith('data:')) return '';
        try {
          const data = JSON.parse(line.slice(5).trim());
          return data.type === 'content_block_delta' ? data.delta?.text || '' : '';
        } catch { return ''; }
      }, onChunk);
    }
    const data = await res.json();
    const text = (data.content || []).filter(part => part.type === 'text').map(part => part.text).join('');
    return json ? parseJsonText(text) : text;
  }

  throw new Error('Provider non supportato');
}
