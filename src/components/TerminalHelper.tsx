import React, { useState, useRef } from 'react';
import { 
  Terminal as TerminalIcon, 
  Sparkles, 
  Copy, 
  Check, 
  Square, 
  ShieldAlert, 
  ShieldCheck, 
  Info 
} from 'lucide-react';
import { AppSettings } from '../types';
import { streamMistralChat } from '../services/mistral';

interface TerminalHelperProps {
  settings: AppSettings;
}

export const TerminalHelper: React.FC<TerminalHelperProps> = ({ settings }) => {
  const [task, setTask] = useState('Nájdi proces bežiaci na porte 3000 a ukonči ho');
  const [shell, setShell] = useState('zsh');
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const sampleTasks = [
    'Zabi proces na porte 8080',
    'Nájdi súbory väčšie ako 100MB a zoraď podľa veľkosti',
    'Vyčisti všetky nepoužívané Docker kontajnery, volume a images',
    'Vytvor tar.gz archív s vynechaním priečinka node_modules',
    'Zisti, ktoré IP adresy majú najviac otvorených spojení',
  ];

  const handleGenerate = async (customTask?: string) => {
    const textToRun = (customTask || task).trim();
    if (!textToRun || isLoading) return;

    const prompt = `Si špičkový expert na Unix a terminál (${shell}).
Používateľ chce vykonať nasledujúcu úlohu: "${textToRun}".

Poskytni:
1. **Presný príkaz (Commands)**: v \`\`\`${shell} bloku
2. **Úroveň bezpečnosti (Safety Level)**: (Bezpečný / Pozor - Zápis / Deštruktívny)
3. **Podrobné vysvetlenie flagov a argumentov**:
4. **Alternatívy alebo užitočné tipy**:`;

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
    // Extract first code block if available
    const codeMatch = output.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
    const textToCopy = codeMatch ? codeMatch[1].trim() : output;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="view-body" style={{ gap: '16px' }}>
      {/* Top Bar Input */}
      <div className="card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label className="input-label" style={{ marginBottom: '6px', display: 'block' }}>
              Čo chceš v termináli vykonať?
            </label>
            <input
              type="text"
              className="input-field"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="Napr. Preveď všetky PNG obrázky v priečinku na WebP formát..."
            />
          </div>

          <div style={{ width: '150px' }}>
            <label className="input-label" style={{ marginBottom: '6px', display: 'block' }}>
              Shell / Systém
            </label>
            <select
              className="select-field"
              value={shell}
              onChange={(e) => setShell(e.target.value)}
            >
              <option value="zsh">macOS (zsh)</option>
              <option value="bash">Linux (bash)</option>
              <option value="powershell">PowerShell (Win/Mac)</option>
            </select>
          </div>

          {isLoading ? (
            <button className="btn btn-secondary" onClick={() => abortControllerRef.current?.abort()}>
              <Square size={15} />
              <span>Zastaviť</span>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => handleGenerate()}>
              <Sparkles size={15} />
              <span>Generovať Príkaz</span>
            </button>
          )}
        </div>

        {/* Preset suggestions */}
        <div style={{ marginTop: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center', marginRight: '4px' }}>Rýchle tipy:</span>
          {sampleTasks.map((st, i) => (
            <button
              key={i}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.04)' }}
              onClick={() => {
                setTask(st);
                handleGenerate(st);
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Output Console Box */}
      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TerminalIcon size={16} color="var(--accent-mistral)" />
            <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Terminálový Sprievodca</span>
          </div>

          {output && (
            <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
              {copied ? <Check size={13} color="var(--accent-emerald)" /> : <Copy size={13} />}
              <span>{copied ? 'Príkaz skopírovaný' : 'Kopírovať príkaz'}</span>
            </button>
          )}
        </div>

        <div
          style={{
            flex: 1,
            background: '#06090e',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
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
              <TerminalIcon size={28} style={{ opacity: 0.3 }} />
              <span>Zadaj úlohu a klikni na <strong>Generovať Príkaz</strong>.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
