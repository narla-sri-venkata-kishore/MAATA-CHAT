import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleHelp,
  Ellipsis,
  Heart,
  Languages,
  LockKeyhole,
  MessageCircle,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';

type Tab = 'chats' | 'settings';
type Dialog = 'invite' | 'privacy' | 'about' | null;

function App() {
  const [tab, setTab] = useState<Tab>('chats');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (!dialog) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDialog(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [dialog]);

  const openDialog = (next: Exclude<Dialog, null>) => setDialog(next);

  return (
    <main className="app-frame">
      <header className="topbar">
        {tab === 'settings' ? (
          <button className="icon-button back-button" aria-label="Back to chats" onClick={() => setTab('chats')}>
            <ArrowLeft size={21} strokeWidth={1.8} />
          </button>
        ) : (
          <div className="brand-mark" aria-hidden="true"><span>మా</span></div>
        )}
        <div className="topbar-title-wrap">
          <h1 className="topbar-title">{tab === 'chats' ? 'Maata Chat' : 'Settings'}</h1>
          {tab === 'chats' && <p className="topbar-subtitle">A little closer, in every language.</p>}
        </div>
        <div className="topbar-actions">
          {tab === 'chats' && (
            <button className="icon-button" aria-label="Invite a family member" onClick={() => openDialog('invite')}>
              <Plus size={22} strokeWidth={1.8} />
            </button>
          )}
          <button className="icon-button" aria-label="More options" onClick={() => openDialog('about')}>
            <Ellipsis size={22} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {tab === 'chats' ? (
        <section className="chat-list-view" aria-label="Chats">
          <label className="search-box">
            <Search size={18} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search chats"
              aria-label="Search chats"
            />
            {query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}
          </label>

          <div className="filter-row" aria-label="Chat filters">
            <button className={`filter-chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')} aria-pressed={filter === 'all'}>All</button>
            <button className={`filter-chip ${filter === 'unread' ? 'active' : ''}`} onClick={() => setFilter('unread')} aria-pressed={filter === 'unread'}>Unread</button>
          </div>

          <div className="empty-state">
            <div className="conversation-art" aria-hidden="true">
              <span className="orbit orbit-one" />
              <span className="orbit orbit-two" />
              <span className="art-spark art-spark-one">✳</span>
              <span className="art-spark art-spark-two">·</span>
              <div className="bubble bubble-back"><span /><span /><span /></div>
              <div className="bubble bubble-front"><Heart size={24} fill="currentColor" strokeWidth={1.5} /></div>
            </div>
            <h2>{query || filter === 'unread' ? 'No chats found' : 'Your people, right here'}</h2>
            <p className="empty-copy">
              {query || filter === 'unread'
                ? 'Try another search, or switch back to all chats.'
                : 'Connect with one family member to start a conversation across languages.'}
            </p>
            {!query && filter === 'all' && (
              <button className="primary-button" onClick={() => openDialog('invite')}>
                <Plus size={18} strokeWidth={2} />
                Invite a family member
              </button>
            )}
            {(query || filter === 'unread') && <button className="text-button" onClick={() => { setQuery(''); setFilter('all'); }}>Show all chats</button>}
          </div>

          <div className="privacy-note">
            <div className="privacy-icon"><LockKeyhole size={16} strokeWidth={1.8} /></div>
            <p><strong>Demo scaffold.</strong> Security isn’t active yet. Don’t send personal messages.</p>
            <button className="note-link" onClick={() => openDialog('privacy')} aria-label="Learn about message protection"><ChevronRight size={18} /></button>
          </div>
        </section>
      ) : (
        <section className="settings-view" aria-label="Settings">
          <div className="profile-panel">
            <div className="profile-avatar"><UserRound size={25} strokeWidth={1.5} /></div>
            <div className="profile-copy"><h2>Your profile</h2><p>Set your name and languages</p></div>
            <ChevronRight className="profile-chevron" size={19} />
          </div>
          <p className="section-label">YOUR CHAT</p>
          <div className="settings-list">
            <button className="settings-row" onClick={() => openDialog('privacy')}>
              <span className="settings-icon gold"><ShieldCheck size={19} /></span><span><strong>How your messages are protected</strong><small>What stays private, and what doesn’t</small></span><ChevronRight size={18} />
            </button>
            <button className="settings-row" onClick={() => openDialog('privacy')}>
              <span className="settings-icon violet"><Sparkles size={18} /></span><span><strong>When Sarvam AI is used</strong><small>AI actions happen only when you choose</small></span><ChevronRight size={18} />
            </button>
            <button className="settings-row" onClick={() => openDialog('about')}>
              <span className="settings-icon blue"><CircleHelp size={19} /></span><span><strong>About Maata Chat</strong><small>Learning demo · not security audited</small></span><ChevronRight size={18} />
            </button>
          </div>
          <div className="settings-callout"><Languages size={18} /><p>Made for the words that bring family closer.</p></div>
        </section>
      )}

      <nav className="bottom-nav" aria-label="Main navigation">
        <button className={`nav-item ${tab === 'chats' ? 'selected' : ''}`} onClick={() => setTab('chats')} aria-current={tab === 'chats' ? 'page' : undefined}>
          <span className="nav-icon-wrap"><MessageCircle size={19} strokeWidth={1.8} /></span><span>Chats</span>
        </button>
        <button className={`nav-item ${tab === 'settings' ? 'selected' : ''}`} onClick={() => setTab('settings')} aria-current={tab === 'settings' ? 'page' : undefined}>
          <span className="nav-icon-wrap"><SettingsIcon size={19} strokeWidth={1.8} /></span><span>Settings</span>
        </button>
      </nav>

      {dialog && <DialogView kind={dialog} onClose={() => setDialog(null)} />}
    </main>
  );
}

function DialogView({ kind, onClose }: { kind: Exclude<Dialog, null>; onClose: () => void }) {
  const copy = {
    invite: {
      icon: <Heart size={21} />,
      title: 'Bring your family closer',
      body: 'The invite flow is the next build step. Once it’s connected, you’ll be able to share a one-time code with one family member.',
      foot: 'No invite has been created or sent.',
      action: 'Got it',
    },
    privacy: {
      icon: <ShieldCheck size={21} />,
      title: 'A note about privacy',
      body: 'This first screen is a frontend scaffold. End-to-end encryption and the Sarvam AI consent flow are not wired up yet, so don’t send real messages or personal information.',
      foot: 'Maata Chat is a learning demo and has not been security audited.',
      action: 'I understand',
    },
    about: {
      icon: <CircleHelp size={21} />,
      title: 'About Maata Chat',
      body: 'A small family chat concept for people who speak different Indian languages. This build is the first interface milestone.',
      foot: 'Learning demo · not security audited',
      action: 'Close',
    },
  }[kind];

  return (
    <div className="dialog-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="dialog-panel" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <button className="dialog-close icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        <div className="dialog-icon">{copy.icon}</div>
        <h2 id="dialog-title">{copy.title}</h2>
        <p>{copy.body}</p>
        <div className="dialog-foot"><Check size={15} />{copy.foot}</div>
        <button className="primary-button dialog-action" onClick={onClose}>{copy.action}</button>
      </section>
    </div>
  );
}

export default App;
