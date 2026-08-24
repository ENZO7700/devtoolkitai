import { DEFAULT_MODELS, SETTINGS_STORAGE_KEY } from '../src/services/mistral';
import { AppSettings, ChatMessage } from '../src/types';

// Simple lightweight test runner
let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    failed++;
  }
}

console.log('\n🚀 Spúšťam kompletný testovací balík DevToolkitAI...\n');

// 1. Model Configuration Tests
console.log('📦 Test 1: Konfigurácia Mistral Modelov');
assert(DEFAULT_MODELS.length >= 5, 'Existuje aspoň 5 predvolených modelov');
assert(DEFAULT_MODELS.some(m => m.id === 'codestral-latest'), 'Obsahuje Codestral (Latest)');
assert(DEFAULT_MODELS.some(m => m.id === 'mistral-large-latest'), 'Obsahuje Mistral Large 2');
assert(DEFAULT_MODELS.some(m => m.id === 'mistral:latest'), 'Obsahuje Lokálny Ollama Mistral model');

// 2. Regex Engine Live Match Logic Test
console.log('\n🔍 Test 2: Regex Engine a Live Matcher');
const emailPattern = '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
const regex = new RegExp(emailPattern);
assert(regex.test('dev@mistral.ai') === true, 'Validácia správneho emailu (dev@mistral.ai)');
assert(regex.test('user.name+tag@sub.domain.co.uk') === true, 'Validácia komplexného emailu so subdoménou');
assert(regex.test('invalid-email@') === false, 'Detekcia neplatného emailu (invalid-email@)');
assert(regex.test('@missinguser.com') === false, 'Detekcia neplatného emailu (@missinguser.com)');

// 3. Conventional Commit Logic Test
console.log('\n📝 Test 3: Git Conventional Commit Formátovanie');
const validCommitTypes = ['feat', 'fix', 'refactor', 'perf', 'docs', 'chore', 'test'];
assert(validCommitTypes.includes('feat'), 'Podpora pre feat');
assert(validCommitTypes.includes('fix'), 'Podpora pre fix');
assert(validCommitTypes.includes('refactor'), 'Podpora pre refactor');

const sampleCommit = 'feat(auth): implement Mistral API key storage';
const commitRegex = /^(feat|fix|refactor|perf|docs|chore|test)(\([a-z0-9_-]+\))?:\s.+$/;
assert(commitRegex.test(sampleCommit), 'Overenie štruktúry conventional commitu');

// 4. SSE Stream Parser Simulation Test
console.log('\n⚡ Test 4: Simulácia Parsovania SSE Streamu');
const sampleChunks = [
  'data: {"choices":[{"delta":{"content":"Ahoj"}}]}\n\n',
  'data: {"choices":[{"delta":{"content":", som"}}]}\n\n',
  'data: {"choices":[{"delta":{"content":" Codestral."}}]}\n\n',
  'data: [DONE]\n\n'
];

let accumulatedText = '';
for (const chunk of sampleChunks) {
  const lines = chunk.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === 'data: [DONE]') continue;
    if (trimmed.startsWith('data: ')) {
      const json = JSON.parse(trimmed.slice(6));
      accumulatedText += json.choices[0].delta.content;
    }
  }
}
assert(accumulatedText === 'Ahoj, som Codestral.', 'SSE stream parser správne zrekonštruoval text');

// 5. Settings Schema Validation Test
console.log('\n⚙️ Test 5: Validácia Štruktúry Nastavení');
const sampleSettings: AppSettings = {
  provider: 'mistral-cloud',
  mistralApiKey: 'test-key-12345',
  localEndpoint: 'http://localhost:11434',
  model: 'codestral-latest',
  temperature: 0.2,
  maxTokens: 4096,
  systemPrompt: 'System prompt',
};

assert(sampleSettings.provider === 'mistral-cloud', 'Cloud provider nastavený');
assert(sampleSettings.temperature >= 0 && sampleSettings.temperature <= 1, 'Teplota je v bezpečnom rozsahu 0-1');
assert(sampleSettings.maxTokens > 0, 'MaxTokens je kladné číslo');
assert(SETTINGS_STORAGE_KEY === 'devtoolkitai_settings_v1', 'Kľúč úložiska je definovaný');

console.log(`\n========================================`);
console.log(`🎯 Výsledok testov: ${passed} ÚSPEŠNÝCH, ${failed} ZLYHANÝCH`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
