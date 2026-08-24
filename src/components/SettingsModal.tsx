import React, { useState } from 'react';
import { 
  X, 
  Key, 
  Server, 
  Cpu, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ExternalLink,
  Shield,
  Eye,
  EyeOff
} from 'lucide-react';
import { AppSettings, ProviderType } from '../types';
import { DEFAULT_MODELS, saveSettings, testConnection } from '../services/mistral';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [formData, setFormData] = useState<AppSettings>({ ...settings });
  const [showKey, setShowKey] = useState(false);
  const [testStatus, setTestStatus] = useState<{ loading: boolean; result?: { success: boolean; message: string } }>({
    loading: false,
  });

  const handleSave = () => {
    saveSettings(formData);
    onUpdateSettings(formData);
    onClose();
  };

  const handleTest = async () => {
    setTestStatus({ loading: true });
    const result = await testConnection(formData);
    setTestStatus({ loading: false, result });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '620px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
          borderColor: 'var(--border-medium)',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-tertiary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={18} color="var(--accent-mistral)" />
            <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Nastavenia Mistral AI & Poskytovateľa</h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Provider Selector Tabs */}
          <div>
            <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>
              Typ Poskytovateľa (AI Provider)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div
                onClick={() => setFormData({ ...formData, provider: 'mistral-cloud', model: 'codestral-latest' })}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${formData.provider === 'mistral-cloud' ? 'var(--accent-mistral)' : 'var(--border-subtle)'}`,
                  background: formData.provider === 'mistral-cloud' ? 'rgba(249, 115, 22, 0.12)' : 'var(--bg-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <Key size={18} color={formData.provider === 'mistral-cloud' ? 'var(--accent-mistral)' : 'var(--text-muted)'} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>Mistral Cloud API</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Codestral, Mistral Large (API kľúč)</div>
                </div>
              </div>

              <div
                onClick={() => setFormData({ ...formData, provider: 'local-ollama', model: 'mistral:latest' })}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${formData.provider === 'local-ollama' ? 'var(--accent-mistral)' : 'var(--border-subtle)'}`,
                  background: formData.provider === 'local-ollama' ? 'rgba(249, 115, 22, 0.12)' : 'var(--bg-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <Server size={18} color={formData.provider === 'local-ollama' ? 'var(--accent-mistral)' : 'var(--text-muted)'} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>Lokálny Mistral (Ollama)</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Beží lokálne na tvojom Macu</div>
                </div>
              </div>
            </div>
          </div>

          {/* Cloud API Key */}
          {formData.provider === 'mistral-cloud' ? (
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="input-label">Mistral API Kľúč</label>
                <a
                  href="https://console.mistral.ai/api-keys/"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--accent-mistral)',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  Získať API kľúč na console.mistral.ai <ExternalLink size={11} />
                </a>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="input-field"
                  placeholder="Vlož svoj Mistral API kľúč (napr. xxxxxxx...)"
                  value={formData.mistralApiKey}
                  onChange={(e) => setFormData({ ...formData, mistralApiKey: e.target.value })}
                  style={{ paddingRight: '40px', fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Kľúč je bezpečne uložený lokálne v tvojom počítači.
              </span>
            </div>
          ) : (
            <div className="input-group">
              <label className="input-label">Lokálny Ollama Endpoint</label>
              <input
                type="text"
                className="input-field"
                placeholder="http://localhost:11434"
                value={formData.localEndpoint}
                onChange={(e) => setFormData({ ...formData, localEndpoint: e.target.value })}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Predvolená adresa pre lokálne bežiaci Ollama server.
              </span>
            </div>
          )}

          {/* Model Selector */}
          <div className="input-group">
            <label className="input-label">Zvolený Model</label>
            <select
              className="select-field"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            >
              {DEFAULT_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.recommendedFor})
                </option>
              ))}
            </select>
            <div style={{ marginTop: '4px' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Alebo zadaj vlastný názov modelu..."
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                style={{ fontSize: '12px', padding: '6px 10px', fontFamily: 'var(--font-mono)' }}
              />
            </div>
          </div>

          {/* Temperature & Token Settings */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="input-label">Teplota (Kreativita):</label>
                <span style={{ fontSize: '12px', color: 'var(--accent-mistral)', fontFamily: 'var(--font-mono)' }}>
                  {formData.temperature}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--accent-mistral)' }}
              />
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>0.1 = presný kód, 0.7 = kreatívnejší</span>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label className="input-label">Max Tokenov:</label>
                <span style={{ fontSize: '12px', color: 'var(--accent-mistral)', fontFamily: 'var(--font-mono)' }}>
                  {formData.maxTokens}
                </span>
              </div>
              <input
                type="range"
                min="1024"
                max="8192"
                step="512"
                value={formData.maxTokens}
                onChange={(e) => setFormData({ ...formData, maxTokens: parseInt(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--accent-mistral)' }}
              />
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Dĺžka výstupu</span>
            </div>
          </div>

          {/* Test Connection Result */}
          {testStatus.result && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '12.5px',
                background: testStatus.result.success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                border: `1px solid ${testStatus.result.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                color: testStatus.result.success ? '#a7f3d0' : '#fca5a5',
              }}
            >
              {testStatus.result.success ? (
                <CheckCircle2 size={16} color="var(--accent-emerald)" />
              ) : (
                <AlertCircle size={16} color="var(--accent-red)" />
              )}
              <span>{testStatus.result.message}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-tertiary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <button className="btn btn-secondary btn-sm" onClick={handleTest} disabled={testStatus.loading}>
            <RefreshCw size={13} className={testStatus.loading ? 'animate-spin' : ''} />
            <span>{testStatus.loading ? 'Testujem spojenie...' : 'Otestovať pripojenie'}</span>
          </button>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              Zrušiť
            </button>
            <button className="btn btn-primary btn-sm" onClick={handleSave}>
              Uložiť Nastavenia
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
