import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';

// Only the browser verifier imports this fixture. The app still calls the real SDK.
export async function startMockGemini() {
  const audiences = [];
  const server = createServer(async (request, response) => {
    try {
      assert.equal(request.method, 'POST');
      assert.ok(request.url.endsWith('/local-test-model:generateContent'));
      assert.equal(request.headers['x-goog-api-key'], 'local-test-only');
      let body = '';
      for await (const chunk of request) {
        body += chunk;
        assert.ok(body.length < 65536);
      }
      const input = JSON.parse(body);
      assert.match(input.systemInstruction.parts[0].text, /untrusted source material/);
      assert.equal(input.generationConfig.responseMimeType, 'application/json');
      const payload = input.contents[0].parts[0].text;
      assert.doesNotMatch(payload, /"employeeId"|"managerId"|"fullName"|@crystalpeople\.example/);
      const { audience, reviews } = JSON.parse(payload);
      assert.ok(reviews.length > 0 && reviews.length <= 6);
      audiences.push(audience);
      const point = (title) => ({
        title,
        explanation: 'Local coaching fixture.',
        evidenceMonths: [reviews[0].reviewMonth],
      });
      const result = {
        summary: 'Local coaching fixture for ' + audience,
        trendInterpretation: 'Compare available reviews.',
        strengths: [point('Quality'), point('Teamwork')],
        developmentAreas: ['Planning', 'Feedback'].map((title) => ({
          ...point(title),
          recommendedAction: 'Request feedback.',
        })),
        developmentPlan: {
          days30: ['Discuss goals.', 'Plan practice.'],
          days60: ['Review progress.', 'Ask for feedback.'],
          days90: ['Reflect.', 'Set next steps.'],
        },
        recommendations: ['Discuss the reviews.', 'Choose a learning goal.'],
        limitations: ['Synthetic response for browser verification.'],
      };
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(
        JSON.stringify({
          candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(result) }] } }],
        }),
      );
    } catch (error) {
      console.error(
        'Local provider rejected request at',
        error.stack?.match(/mock-gemini\.mjs:\d+/)?.[0],
      );
      response.writeHead(400).end();
    }
  });
  server.listen(3217, '127.0.0.1');
  await once(server, 'listening');
  return { audiences, close: () => server.close() };
}
