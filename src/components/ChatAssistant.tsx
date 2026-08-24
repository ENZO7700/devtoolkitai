import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Square, 
  Trash2, 
  Copy, 
  Check, 
  Sparkles, 
  Terminal, 
  Code, 
  Bot, 
  User,
  AlertCircle
} from 'lucide-react';
import { AppSettings, ChatMessage } from '../types';
import { streamMistralChat } from '../services/mistral';

interface ChatAssistantProps {
  settings: AppSettings;
  onOpenSettings: () => void;
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({ settings, onOpenSettings }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Ahoj! Som tvoj vývojársky asistent poháňaný **Mistral AI** (${settings.model}). 

Ako ti dnes môžem pomôcť? Môžeš sa opýtať na:
- Generovanie alebo optimalizáciu kódu
- Debugging chýb a stack traceov
- Návrh architektúry alebo databázových schém
- Konfiguráciu Docker, Kubernetes, CI/CD`,
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt || input).trim();
    if (!textToSend || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: Date.now(),
    };

    const assistantMsgId = `assistant-${Date.now()}`;
    const initialAssistantMessage: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      model: settings.model,
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMessage, initialAssistantMessage]);
    setInput('');
    setIsLoading(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const conversationHistory = [...messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      await streamMistralChat(
        conversationHistory,
        settings,
        (chunk) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? { ...msg, content: msg.content + chunk }
                : msg
            )
          );
        },
        abortController.signal
      );
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  content: `⚠️ **Chyba pri volaní Mistral AI:**\n${err.message || err}\n\n*Skontroluj svoje nastavenia a API kľúč.*`,
                }
              : msg
          )
        );
      }
    } finally {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId ? { ...msg, isStreaming: false } : msg
        )
      );
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: `Konverzácia bola vymazaná. Som pripravený na nové otázky (${settings.model}).`,
        timestamp: Date.now(),
      },
    ]);
  };

  const quickPrompts = [
    { title: 'Rust Async Pattern', prompt: 'Ukáž príklad Tokio async taskov s mpsc kanálom v Ruste' },
    { title: 'React Hook Memo', prompt: 'Kedy a ako správne použiť useMemo vs useCallback v Reacte s príkladom' },
    { title: 'Docker Multi-stage', prompt: 'Vytvor optimalizovaný multi-stage Dockerfile pre Node/Vite aplikáciu' },
  ];

  const renderFormattedContent = (content: string, msgId: string) => {
    // Split by code blocks ```lang ... ```
    const parts = content.split(/(```[\s\S]*?```)/g);
    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).trim().split('\n');
        const language = lines[0].trim().match(/^[a-zA-Z0-9_-]+$/) ? lines[0].trim() : 'code';
        const codeText = lines[0].trim().match(/^[a-zA-Z0-9_-]+$/) ? lines.slice(1).join('\n') : lines.join('\n');
        const codeBlockId = `${msgId}-block-${index}`;

        return (
          <div key={index} className="code-block-container">
            <div className="code-block-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Code size={13} color="var(--accent-mistral)" />
                <span style={{ textTransform: 'uppercase' }}>{language}</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', fontSize: '11px' }}
                onClick={() => handleCopy(codeText, codeBlockId)}
              >
                {copiedId === codeBlockId ? (
                  <>
                    <Check size={12} color="var(--accent-emerald)" />
                    <span style={{ color: 'var(--accent-emerald)' }}>Skopírované</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Kopírovať kód</span>
                  </>
                )}
              </button>
            </div>
            <pre className="code-block-body">
              <code>{codeText}</code>
            </pre>
          </div>
        );
      }

      // Simple paragraphs rendering
      return (
        <div key={index} style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
          {part}
        </div>
      );
    });
  };

  const isCloudWithoutKey = settings.provider === 'mistral-cloud' && !settings.mistralApiKey.trim();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Warning if API key is missing */}
      {isCloudWithoutKey && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
            padding: '10px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fca5a5', fontSize: '13px' }}>
            <AlertCircle size={16} color="var(--accent-red)" />
            <span>Pre odosielanie požiadaviek je potrebné zadať Mistral API kľúč.</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onOpenSettings}>
            Otvoriť Nastavenia
          </button>
        </div>
      )}

      {/* Chat Messages List */}
      <div className="view-body" style={{ gap: '16px' }}>
        {messages.map((msg) => {
          const isAssistant = msg.role === 'assistant';
          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                gap: '14px',
                maxWidth: '90%',
                alignSelf: isAssistant ? 'flex-start' : 'flex-end',
              }}
            >
              {isAssistant && (
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Bot size={18} color="var(--accent-mistral)" />
                </div>
              )}

              <div
                style={{
                  background: isAssistant ? 'var(--bg-card)' : 'rgba(249, 115, 22, 0.15)',
                  border: `1px solid ${isAssistant ? 'var(--border-subtle)' : 'rgba(249, 115, 22, 0.3)'}`,
                  borderRadius: 'var(--radius-lg)',
                  padding: '14px 18px',
                  boxShadow: 'var(--shadow-sm)',
                  position: 'relative',
                }}
              >
                <div className="markdown-body">
                  {renderFormattedContent(msg.content, msg.id)}
                  {msg.isStreaming && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: '6px',
                        height: '14px',
                        background: 'var(--accent-mistral)',
                        marginLeft: '4px',
                        animation: 'pulse 1s infinite',
                      }}
                    />
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '8px',
                    paddingTop: '6px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {isAssistant && msg.content && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 6px', fontSize: '11px' }}
                      onClick={() => handleCopy(msg.content, msg.id)}
                    >
                      {copiedId === msg.id ? <Check size={12} color="var(--accent-emerald)" /> : <Copy size={12} />}
                      <span>Kopírovať</span>
                    </button>
                  )}
                </div>
              </div>

              {!isAssistant && (
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-mistral)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    color: '#fff',
                  }}
                >
                  <User size={18} />
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      {messages.length <= 2 && (
        <div style={{ padding: '0 24px 10px 24px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '11.5px', borderRadius: '9999px' }}
              onClick={() => handleSend(qp.prompt)}
            >
              <Sparkles size={12} color="var(--accent-mistral)" />
              <span>{qp.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div
        style={{
          background: 'var(--bg-glass)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--border-subtle)',
          padding: '16px 24px',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
          <button
            className="btn btn-secondary"
            title="Vymazať históriu"
            onClick={handleClearHistory}
            disabled={isLoading}
            style={{ padding: '10px 12px' }}
          >
            <Trash2 size={16} />
          </button>

          <div style={{ flex: 1, position: 'relative' }}>
            <textarea
              className="textarea-field"
              placeholder={`Opýtaj sa ${settings.model}... (Stlač Enter pre odoslanie, Shift+Enter pre nový riadok)`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={2}
              style={{ resize: 'none', paddingRight: '45px' }}
            />
          </div>

          {isLoading ? (
            <button className="btn btn-secondary" onClick={handleStop} style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171' }}>
              <Square size={16} />
              <span>Zastaviť</span>
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={() => handleSend()}
              disabled={!input.trim() || isCloudWithoutKey}
              style={{ opacity: !input.trim() || isCloudWithoutKey ? 0.6 : 1 }}
            >
              <Send size={16} />
              <span>Odoslať</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
