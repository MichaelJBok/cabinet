export async function callAnthropic(prompt, maxTokens = 4000) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      // Server-side refusal fallback: if the model declines, the API re-runs the request on a fallback model.
      'anthropic-beta': 'server-side-fallback-2026-07-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-5-5',
      // Thinking is on by default on Sonnet 5.5 and counts toward max_tokens; low effort keeps it short for these simple JSON tasks.
      max_tokens: maxTokens,
      output_config: { effort: 'low' },
      fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || JSON.stringify(data));
  if (data.stop_reason === 'refusal') {
    throw new Error(`Request declined${data.stop_details?.category ? ` (${data.stop_details.category})` : ''}`);
  }
  // Responses can begin with thinking blocks, so pick out the text blocks by type.
  return (data.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}
