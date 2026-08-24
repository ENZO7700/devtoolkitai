import React, { useState, useRef, useMemo } from 'react';
import { 
  Regex as RegexIcon, 
  Sparkles, 
  Copy, 
  Check, 
  Play, 
  Square, 
  CheckCircle2, 
  XCircle 
} from 'lucide-react';
import { AppSettings } from '../types';
import { streamMistralChat } from '../services/mistral';

interface RegexWizardProps {
  settings: AppSettings;
}

export const RegexWizard: React.FC<RegexWizardProps> = ({ settings }) => {
  const [description, setDescription] = useState('Overenie emailovej adresy s podporou subdomén a moderných koncoviek');
  const [flavor, setFlavor] = useState('javascript');
  const [regexPattern, setRegexPattern] = useState('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');
  const [regexFlags, setRegexFlags] = useState('g');
  const [testString, setTestString] = useState('test.user@sub.domain.com\ninvalid-email@\nadmin@company.sk\nuser@domain');
  const [explanation, setExplanation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Live test matching
  const testResults = useMemo(() => {
    if (!regexPattern) return [];
    try {
      const reg = new RegExp(regexPattern, regexFlags.includes('g') ? regexFlags : `${regexFlags}g`);
      const lines = testString.split('\n');
      return lines.map((line) => {
        const isMatch = new RegExp(regexPattern, regexFlags.replace('g', '')).test(line);
        return { line, isMatch };
      });
    } catch {
      return [];
    }
  }, [regexPattern, regexFlags, testString]);

  const handleGenerate = async () => {
    if (!description.trim() || isLoading) return;

    const prompt = `Si expert na regulárne výrazy. Vytvor optimalizovaný regulárny výraz pre:
"${description}" (Flavor: ${flavor}).

Odpoveď štruktúruj presne takto:
1. REGEX: <iba samotný regulárny výraz bez delimiterov>
2. FLAGS: <odporúčané flagy, napr. g, i, m>
3. VYSVETLENIE: <prehľadné vysvetlenie jednotlivých častí a skupín>
4. PRÍKLADY ZHODY A NEZHODY: <krátky zoznam testovacích reťazcov>`;

    setExplanation('');
    setIsLoading(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    let fullText = '';
    try {
      await streamMistralChat(
        [{ role: 'user', content: prompt }],
        settings,
        (chunk) => {
          fullText += chunk;
          setExplanation((prev) => prev + chunk);

          // Try to extract regex if formatted
          const regexMatch = fullText.match(/1\.\s*REGEX:\s*`?([^\n`]+)`?/i);
          if (regexMatch && regexMatch[1]) {
            setRegexPattern(regexMatch[1].trim());
          }
          const flagsMatch = fullText.match(/2\.\s*FLAGS:\s*`?([^\n`]+)`?/i);
          if (flagsMatch && flagsMatch[1]) {
            setRegexFlags(flagsMatch[1].trim());
          }
        },
        abortController.signal
      );
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setExplanation(`⚠️ Chyba: ${err.message || err}`);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="view-body" style={{ gap: '16px' }}>
      {/* Top Generator Input */}
      <div className="card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label className="input-label" style={{ marginBottom: '6px', display: 'block' }}>
              Popíš, čo má regulárny výraz vyhľadávať alebo validovať
            </label>
            <input
              type="text"
              className="input-field"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Napr. Slovenský IBAN, telefónne číslo vo formáte +421..., hexadecimálna farba..."
            />
          </div>

          <div style={{ width: '150px' }}>
            <label className="input-label" style={{ marginBottom: '6px', display: 'block' }}>
              Engine / Jazyk
            </label>
            <select
              className="select-field"
              value={flavor}
              onChange={(e) => setFlavor(e.target.value)}
            >
              <option value="javascript">JavaScript / TS</option>
              <option value="python">Python (re)</option>
              <option value="rust">Rust (regex)</option>
              <option value="pcre">PCRE / PHP</option>
            </select>
          </div>

          {isLoading ? (
            <button className="btn btn-secondary" onClick={() => abortControllerRef.current?.abort()}>
              <Square size={15} />
              <span>Zastaviť</span>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleGenerate}>
              <Sparkles size={15} />
              <span>Generovať Regex</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Regex & Interactive Tester */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', flex: 1 }}>
        {/* Left: Pattern & Test inputs */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px', gap: '12px' }}>
          <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Regulárny výraz & Testovacie reťazce</span>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                className="input-field"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--accent-mistral)' }}
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                placeholder="Regulárny výraz..."
              />
            </div>
            <input
              type="text"
              className="input-field"
              style={{ width: '60px', fontFamily: 'var(--font-mono)', textAlign: 'center' }}
              value={regexFlags}
              onChange={(e) => setRegexFlags(e.target.value)}
              placeholder="flags"
              title="RegExp flags (g, i, m, s)"
            />
          </div>

          <label className="input-label" style={{ marginTop: '4px' }}>
            Testovacie vstupy (každý riadok zvlášť):
          </label>
          <textarea
            className="code-editor"
            value={testString}
            onChange={(e) => setTestString(e.target.value)}
            style={{ flex: 1, minHeight: '120px' }}
          />

          {/* Live matches view */}
          <div style={{ background: '#06090e', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '10px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Výsledky zhody v reálnom čase:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '120px', overflowY: 'auto' }}>
              {testResults.map((res, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    background: res.isMatch ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.08)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <span style={{ color: res.isMatch ? '#a7f3d0' : '#fca5a5' }}>{res.line || '<prázdny riadok>'}</span>
                  {res.isMatch ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-emerald)', fontSize: '11px' }}>
                      <CheckCircle2 size={13} /> Zhoda
                    </span>
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-red)', fontSize: '11px' }}>
                      <XCircle size={13} /> Nezhoduje sa
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Explanation */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Vysvetlenie Mistral AI</span>
            {explanation && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  navigator.clipboard.writeText(regexPattern);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
                <span>{copied ? 'Skopírované' : 'Kopírovať vzor'}</span>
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
            {explanation ? (
              <div className="markdown-body" style={{ whiteSpace: 'pre-wrap', fontSize: '12.5px' }}>
                {explanation}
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
                <RegexIcon size={26} style={{ opacity: 0.3 }} />
                <span>Zadaj požiadavku a klikni na <strong>Generovať Regex</strong>.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
