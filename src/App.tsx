import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatAssistant } from './components/ChatAssistant';
import { CodeRefactor } from './components/CodeRefactor';
import { GitAssistant } from './components/GitAssistant';
import { RegexWizard } from './components/RegexWizard';
import { TerminalHelper } from './components/TerminalHelper';
import { SettingsModal } from './components/SettingsModal';
import { ActiveTab, AppSettings } from './types';
import { getStoredSettings } from './services/mistral';
import { Sparkles, Sliders, Cpu } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [settings, setSettings] = useState<AppSettings>(getStoredSettings);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Global Keyboard shortcuts (Cmd+1..5, Cmd+,)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setShowSettingsModal((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '1') {
        e.preventDefault();
        setActiveTab('chat');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '2') {
        e.preventDefault();
        setActiveTab('refactor');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '3') {
        e.preventDefault();
        setActiveTab('git');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '4') {
        e.preventDefault();
        setActiveTab('regex');
      } else if ((e.metaKey || e.ctrlKey) && e.key === '5') {
        e.preventDefault();
        setActiveTab('terminal');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getTabHeader = () => {
    switch (activeTab) {
      case 'chat':
        return {
          title: 'Mistral AI Kód Asistent',
          subtitle: 'Inteligentné generovanie kódu, debugging a technické konzultácie',
        };
      case 'refactor':
        return {
          title: 'Kód Refactoring & Analýza',
          subtitle: 'Optimalizácia, hľadanie chýb, generovanie unit testov a typov',
        };
      case 'git':
        return {
          title: 'Git Commit & PR Generátor',
          subtitle: 'Automatické zhrnutie zmien a konvenčné správy z git diffu',
        };
      case 'regex':
        return {
          title: 'Regex Wizard & Live Tester',
          subtitle: 'Tvorba regulárnych výrazov v prirodzenom jazyku a okamžitý test zhody',
        };
      case 'terminal':
        return {
          title: 'CLI & Shell Sprievodca',
          subtitle: 'Preklad úloh do bezpečných unixových príkazov s detailným vysvetlením',
        };
      default:
        return { title: 'DevToolkitAI', subtitle: '' };
    }
  };

  const headerInfo = getTabHeader();

  return (
    <div className="app-container">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      {/* Main Workspace Area */}
      <main className="main-content">
        {/* Top Header Bar */}
        <header className="top-bar">
          <div className="view-title-container">
            <div>
              <h1 className="view-title">{headerInfo.title}</h1>
              <p className="view-subtitle">{headerInfo.subtitle}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              className="model-pill"
              onClick={() => setShowSettingsModal(true)}
              style={{ cursor: 'pointer' }}
              title="Klikni pre zmenu modelu alebo nastavení"
            >
              <Cpu size={14} />
              <span>{settings.model}</span>
            </div>

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowSettingsModal(true)}
              title="Nastavenia (⌘,)"
            >
              <Sliders size={14} />
              <span>Nastavenia</span>
            </button>
          </div>
        </header>

        {/* Dynamic View Tab */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {activeTab === 'chat' && (
            <ChatAssistant settings={settings} onOpenSettings={() => setShowSettingsModal(true)} />
          )}
          {activeTab === 'refactor' && <CodeRefactor settings={settings} />}
          {activeTab === 'git' && <GitAssistant settings={settings} />}
          {activeTab === 'regex' && <RegexWizard settings={settings} />}
          {activeTab === 'terminal' && <TerminalHelper settings={settings} />}
        </div>
      </main>

      {/* Settings Modal */}
      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={setSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
};
