import React, { useState, useRef } from 'react';
import { 
  GitCommit, 
  GitPullRequest, 
  Sparkles, 
  Copy, 
  Check, 
  FileCode, 
  Square, 
  Send 
} from 'lucide-react';
import { AppSettings } from '../types';
import { streamMistralChat } from '../services/mistral';

interface GitAssistantProps {
  settings: AppSettings;
}

export const GitAssistant: React.FC<GitAssistantProps> = ({ settings }) => {
  const [mode, setMode] = useState<'commit' | 'pr'>('commit');
  const [gitDiff, setGitDiff] = useState(`diff --git a/src/auth.ts b/src/auth.ts
index 1234abc..5678def 100644
--- a/src/auth.ts
+++ b/src/auth.ts
@@ -10,4 +10,12 @@ export async function login(user, pass) {
-  return jwt.sign({ user }, SECRET);
+  const validatedUser = await db.users.findUnique({ where: { email: user } });
+  if (!validatedUser || !await bcrypt.compare(pass, validatedUser.passwordHash)) {
+    throw new Error('Invalid credentials');
+  }
+  return jwt.sign({ userId: validatedUser.id, role: validatedUser.role }, SECRET, { expiresIn: '8h' });
}`);
  const [commitType, setCommitType] = useState('feat');
  const [scope, setScope] = useState('auth');
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleGenerate = async () => {
    if (!gitDiff.trim() || isLoading) return;

    let prompt = '';
    if (mode === 'commit') {
      prompt = `Na základe nasledujúceho git diffu alebo popisu zmien vytvor 3 najvhodnejšie Conventional Commit správy.
Požadovaný typ: ${commitType}${scope ? `(${scope})` : ''}.
Formát každej správy:
- Riadok 1: <typ>(<scope>): <stručný imperatívny popis>
- Riadok 2: prázdny
- Riadok 3+: podrobnejšie vysvetlenie prečo a čo sa zmenilo (odrážky)

Git Diff / Zmeny:
\`\`\`diff
${gitDiff}
\`\`\``;
    } else {
      prompt = `Na základe nasledujúceho git diffu alebo zmien vytvor profesionálny GitHub Pull Request popis.
Obsah PR popisu:
- ## 📝 Popis zmien (Overview)
- ## 🚀 Kľúčové zmeny (Key Changes)
- ## 🧪 Ako otestovať (How to test)
- ## ⚠️ Breaking Changes / Migrácie (ak nejaké sú)

Git Diff / Zmeny:
\`\`\`diff
${gitDiff}
\`\`\``;
    }

    setOutput('');
    setIsLoading(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      await streamMistralChat(
        [{ role: 'user', content: prompt }],
        settings,
        (chunk) => {
          setOutput((prev) => prev + chunk);
        },
        abortController.signal
      );
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setOutput(`⚠️ Chyba: ${err.message || err}`);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="view-body" style={{ gap: '16px' }}>
      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          className={`btn ${mode === 'commit' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setMode('commit')}
        >
          <GitCommit size={16} />
          <span>Conventional Commit Generátor</span>
        </button>
        <button
          className={`btn ${mode === 'pr' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setMode('pr')}
        >
          <GitPullRequest size={16} />
          <span>Pull Request Popis</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', flex: 1, minHeight: '400px' }}>
        {/* Input Diff Column */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Git Diff alebo popis zmien</span>
            {mode === 'commit' && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  className="select-field"
                  value={commitType}
                  onChange={(e) => setCommitType(e.target.value)}
                  style={{ width: 'auto', padding: '3px 8px', fontSize: '12px' }}
                >
                  <option value="feat">feat (Nová funkcia)</option>
                  <option value="fix">fix (Oprava chyby)</option>
                  <option value="refactor">refactor (Refaktoring)</option>
                  <option value="perf">perf (Výkon)</option>
                  <option value="docs">docs (Dokumentácia)</option>
                  <option value="chore">chore (Údržba/Build)</option>
                  <option value="test">test (Testy)</option>
                </select>
                <input
                  type="text"
                  placeholder="Scope (napr. auth, ui)"
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="input-field"
                  style={{ width: '130px', padding: '3px 8px', fontSize: '12px' }}
                />
              </div>
            )}
          </div>

          <textarea
            className="code-editor"
            value={gitDiff}
            onChange={(e) => setGitDiff(e.target.value)}
            placeholder="Vlož výstup z `git diff` alebo zoznam vykonaných zmien..."
            style={{ flex: 1, minHeight: '260px' }}
          />

          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
            {isLoading ? (
              <button className="btn btn-secondary" onClick={() => abortControllerRef.current?.abort()}>
                <Square size={15} />
                <span>Zastaviť</span>
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleGenerate} disabled={!gitDiff.trim()}>
                <Sparkles size={15} />
                <span>{mode === 'commit' ? 'Generovať Commit Správu' : 'Generovať PR Popis'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Output Column */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Vygenerovaný výsledok</span>
            {output && (
              <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                {copied ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
                <span>{copied ? 'Skopírované' : 'Kopírovať'}</span>
              </button>
            )}
          </div>

          <div
            style={{
              flex: 1,
              background: '#06090e',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              overflowY: 'auto',
            }}
          >
            {output ? (
              <div className="markdown-body" style={{ whiteSpace: 'pre-wrap', fontSize: '13px' }}>
                {output}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  gap: '8px',
                }}
              >
                <GitCommit size={26} style={{ opacity: 0.3 }} />
                <span>Vlož git diff a klikni na <strong>Generovať</strong>.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
