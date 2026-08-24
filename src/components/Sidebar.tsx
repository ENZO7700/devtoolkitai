import React from 'react';
import { 
  MessageSquareCode, 
  Code2, 
  GitBranch, 
  Regex, 
  Terminal, 
  Settings, 
  Zap
} from 'lucide-react';
import { ActiveTab, AppSettings } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  settings: AppSettings;
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  settings,
  onOpenSettings,
}) => {
  const navItems = [
    { id: 'chat' as ActiveTab, label: 'Mistral Chat', icon: MessageSquareCode, badge: 'Codestral' },
    { id: 'refactor' as ActiveTab, label: 'Kód & Refactoring', icon: Code2 },
    { id: 'git' as ActiveTab, label: 'Git & PR Asistent', icon: GitBranch },
    { id: 'regex' as ActiveTab, label: 'Regex Wizard', icon: Regex },
    { id: 'terminal' as ActiveTab, label: 'CLI & Shell Helper', icon: Terminal },
  ];

  const isCloud = settings.provider === 'mistral-cloud';
  const hasKey = !!settings.mistralApiKey.trim();

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="brand-header">
        <div className="brand-icon">
          <Zap size={18} />
        </div>
        <div>
          <div className="brand-title">DevToolkitAI</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Poháňané Mistral AI</div>
        </div>
        <span className="brand-badge">v2.0</span>
      </div>

      {/* Nav List */}
      <div className="nav-group-title">Nástroje Vývojára</div>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && (
                <span
                  style={{
                    fontSize: '9.5px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: 'rgba(249, 115, 22, 0.2)',
                    color: 'var(--accent-mistral)',
                    fontWeight: 600,
                  }}
                >
                  {item.badge}
                </span>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer / Status & Settings */}
      <div className="sidebar-footer">
        <div
          className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={onOpenSettings}
          style={{ marginBottom: '12px' }}
        >
          <Settings size={18} />
          <span>Nastavenia & API</span>
        </div>

        <div className="status-card">
          <div className={`status-dot ${isCloud && !hasKey ? 'offline' : ''}`} />
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isCloud ? 'Mistral Cloud' : 'Lokálny Mistral (Ollama)'}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
              {isCloud ? (hasKey ? settings.model : 'Chýba API kľúč') : settings.model}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
