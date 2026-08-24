import React, { useState, useRef } from 'react';
import { 
  Wand2, 
  Bug, 
  HelpCircle, 
  TestTube, 
  FileText, 
  Sparkles, 
  Copy, 
  Check, 
  Play, 
  Square,
  ArrowRight,
  Code
} from 'lucide-react';
import { AppSettings } from '../types';
import { streamMistralChat } from '../services/mistral';

interface CodeRefactorProps {
  settings: AppSettings;
}

export const CodeRefactor: React.FC<CodeRefactorProps> = ({ settings }) => {
  const [code, setCode] = useState(`// Vlož kód sem na refaktoring, analýzu alebo testy
function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i < items.length; i++) {
    if (items[i].price != null) {
      total = total + items[i].price * (items[i].qty || 1);
    }
  }
  return total;
}`);
  const [language, setLanguage] = useState('typescript');
  const [customInstruction, setCustomInstruction] = useState('');
  const [selectedAction, setSelectedAction] = useState('refactor');
  const [output, setOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const actions = [
    {
      id: 'refactor',
      title: 'Refaktorovať & Modernizovať',
      desc: 'Optimalizácia čistoty, čitateľnosti a moderných syntaktických prvkov',
      icon: Wand2,
      prompt: (src: string, lang: string) =>
        `Refaktoruj nasledujúci kód v jazyku ${lang}. Zachovaj rovnakú funkčnosť, ale vylepši čitateľnosť, výkon, idiomatické konvencie a modularitu. Poskytni refaktorovaný kód a krátke zhrnutie zmien.\n\n\`\`\`${lang}\n${src}\n\`\`\``,
    },
    {
      id: 'bugs',
      title: 'Hľadanie chýb a zraniteľností',
      desc: 'Detekcia bezpečnostných slabín, memory leakov a hraničných prípadov',
      icon: Bug,
      prompt: (src: string, lang: string) =>
        `Dôkladne analyzuj nasledujúci kód v jazyku ${lang}. Nájdi potenciálne bugy, bezpečnostné riziká, null-pointer chyby, race conditions alebo neošetrené stavy. Navrhni opravy:\n\n\`\`\`${lang}\n${src}\n\`\`\``,
    },
    {
      id: 'explain',
      title: 'Vysvetliť kód podrobne',
      desc: 'Krok za krokom vysvetlenie logiky, algoritmov a architektúry',
      icon: HelpCircle,
      prompt: (src: string, lang: string) =>
        `Podrobne a zrozumiteľne vysvetli nasledujúci kód v jazyku ${lang}. Čo kód robí, ako fungujú jednotlivé časti, aká je časová a priestorová zložitosť (Big-O):\n\n\`\`\`${lang}\n${src}\n\`\`\``,
    },
    {
      id: 'tests',
      title: 'Vygenerovať Unit Testy',
      desc: 'Automatická tvorba testov s pokrytím hraničných prípadov',
      icon: TestTube,
      prompt: (src: string, lang: string) =>
        `Napíš kompletnú sadu unit testov pre nasledujúci kód v jazyku ${lang} (použi moderný testovací framework ako Vitest/Jest/Pytest/Rust test). Pokry štandardné stavy, hraničné prípady (edge-cases) aj chybové stavy:\n\n\`\`\`${lang}\n${src}\n\`\`\``,
    },
    {
      id: 'docs',
      title: 'Pridať Typy & JSDoc / Docstringy',
      desc: 'Doplnenie TypeScript typov, rozhraní a dokumentačných komentárov',
      icon: FileText,
      prompt: (src: string, lang: string) =>
        `Doplň do nasledujúceho kódu v jazyku ${lang} presné typové anotácie (interfaces, types) a kompletnú štruktúrovanú dokumentáciu (JSDoc/Rustdoc/Docstring):\n\n\`\`\`${lang}\n${src}\n\`\`\``,
    },
  ];

  const handleExecute = async () => {
    if (!code.trim() || isLoading) return;

    let promptText = '';
    if (selectedAction === 'custom') {
      promptText = `${customInstruction || 'Uprav kód podľa najlepších štandardov'}:\n\n\`\`\`${language}\n${code}\n\`\`\``;
    } else {
      const act = actions.find((a) => a.id === selectedAction);
      promptText = act ? act.prompt(code, language) : code;
    }

    setOutput('');
    setIsLoading(true);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      await streamMistralChat(
        [{ role: 'user', content: promptText }],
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

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="view-body" style={{ gap: '20px' }}>
      {/* Action Selector Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
        {actions.map((act) => {
          const Icon = act.icon;
          const isSelected = selectedAction === act.id;
          return (
            <div
              key={act.id}
              onClick={() => setSelectedAction(act.id)}
              className="card"
              style={{
                cursor: 'pointer',
                padding: '12px 14px',
                borderColor: isSelected ? 'var(--accent-mistral)' : 'var(--border-subtle)',
                background: isSelected ? 'rgba(249, 115, 22, 0.1)' : 'var(--bg-card)',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <Icon size={16} color={isSelected ? 'var(--accent-mistral)' : 'var(--text-secondary)'} />
                <span style={{ fontWeight: 600, fontSize: '13px', color: isSelected ? '#fff' : 'var(--text-primary)' }}>
                  {act.title}
                </span>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4' }}>{act.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Editor & Output Split View */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', flex: 1, minHeight: '420px' }}>
        {/* Source Code Panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Code size={16} color="var(--accent-mistral)" />
              <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Zdrojový Kód</span>
            </div>

            <select
              className="select-field"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{ width: 'auto', padding: '4px 10px', fontSize: '12px' }}
            >
              <option value="typescript">TypeScript</option>
              <option value="javascript">JavaScript</option>
              <option value="rust">Rust</option>
              <option value="python">Python</option>
              <option value="go">Go</option>
              <option value="sql">SQL</option>
              <option value="html">HTML / CSS</option>
              <option value="bash">Bash / Shell</option>
            </select>
          </div>

          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Vlož kód sem..."
            style={{ flex: 1, minHeight: '260px', width: '100%' }}
          />

          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Vlastná dodatočná požiadavka (voliteľné)..."
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              style={{ fontSize: '12.5px', padding: '8px 12px' }}
            />
            {isLoading ? (
              <button className="btn btn-secondary" onClick={handleStop} style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171' }}>
                <Square size={16} />
                <span>Zastaviť</span>
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleExecute} disabled={!code.trim()}>
                <Play size={15} />
                <span>Spustiť</span>
              </button>
            )}
          </div>
        </div>

        {/* AI Result Output Panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={16} color="var(--accent-cyan)" />
              <span style={{ fontWeight: 600, fontSize: '13.5px' }}>Výsledok & Analýza Mistral</span>
            </div>

            {output && (
              <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check size={13} color="var(--accent-emerald)" />
                    <span style={{ color: 'var(--accent-emerald)' }}>Skopírované</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Kopírovať výsledok</span>
                  </>
                )}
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
              maxHeight: '480px',
            }}
          >
            {output ? (
              <div className="markdown-body" style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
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
                  textAlign: 'center',
                  gap: '8px',
                }}
              >
                <Sparkles size={28} style={{ opacity: 0.3 }} />
                <span>Klikni na <strong>Spustiť</strong> pre vygenerovanie analýzy a optimalizovaného kódu.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
