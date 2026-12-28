import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Edit3, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import type { GuideCategory, GuidePost } from '../types/board';

const CATEGORIES: GuideCategory[] = [
  'Newbie Guide',
  'GvG Rules',
  'Build & Roles',
  'Announcements',
  'Other',
];

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} style={{ color: 'var(--text)', fontWeight: 600 }}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          style={{
            background: 'var(--raised)',
            border: '1px solid var(--border)',
            borderRadius: 4,
            padding: '0 5px',
            fontSize: 12,
            color: 'var(--text)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderMarkdownLite(content: string): React.ReactNode {
  const lines = content.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      nodes.push(
        <ol key={key} style={{ margin: '8px 0 12px', paddingLeft: 20, color: '#d4d6dc' }}>
          {listItems.map((item, i) => (
            <li key={i} style={{ marginBottom: 4 }}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
    } else {
      nodes.push(
        <ul key={key} style={{ margin: '8px 0 12px', paddingLeft: 20, color: '#d4d6dc' }}>
          {listItems.map((item, i) => (
            <li key={i} style={{ marginBottom: 4 }}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${idx}`);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(`list-${idx}`);
      nodes.push(<h4 key={idx} style={{ margin: '14px 0 6px', fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{line.slice(4)}</h4>);
    } else if (line.startsWith('## ')) {
      flushList(`list-${idx}`);
      nodes.push(<h3 key={idx} style={{ margin: '18px 0 8px', fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>{line.slice(3)}</h3>);
    } else if (line.startsWith('# ')) {
      flushList(`list-${idx}`);
      nodes.push(<h2 key={idx} style={{ margin: '18px 0 8px', fontSize: 19, fontWeight: 600, color: 'var(--text)' }}>{line.slice(2)}</h2>);
    } else if (/^[-*]\s+/.test(line)) {
      if (listItems.length > 0 && listOrdered) flushList(`list-${idx}`);
      listOrdered = false;
      listItems.push(line.replace(/^[-*]\s+/, ''));
    } else if (/^\d+\.\s+/.test(line)) {
      if (listItems.length > 0 && !listOrdered) flushList(`list-${idx}`);
      listOrdered = true;
      listItems.push(line.replace(/^\d+\.\s+/, ''));
    } else {
      flushList(`list-${idx}`);
      nodes.push(<p key={idx} style={{ margin: '0 0 10px', color: '#d4d6dc', lineHeight: 1.6 }}>{renderInline(line)}</p>);
    }
  });
  flushList('list-end');
  return nodes;
}

export const GuidePage: React.FC = () => {
  const { state, addGuide, updateGuide, deleteGuide, showToast } = useBoard();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | GuideCategory>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(() => state.guides[0]?.id ?? null);
  const [mode, setMode] = useState<'view' | 'edit' | 'create'>('view');
  const [mobilePane, setMobilePane] = useState<'list' | 'detail'>('list');

  // Editor draft
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<GuideCategory>('Newbie Guide');
  const [draftAuthor, setDraftAuthor] = useState('');
  const [draftPinned, setDraftPinned] = useState(false);
  const [draftContent, setDraftContent] = useState('');

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.guides]
      .filter((g) => {
        if (categoryFilter !== 'ALL' && g.category !== categoryFilter) return false;
        if (q && !g.title.toLowerCase().includes(q) && !g.content.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [state.guides, search, categoryFilter]);

  const activeGuide: GuidePost | undefined =
    state.guides.find((g) => g.id === selectedId) ?? filteredGuides[0];

  const startCreate = () => {
    setDraftTitle('');
    setDraftCategory('Newbie Guide');
    setDraftAuthor('');
    setDraftPinned(false);
    setDraftContent('## Summary\nWrite your guide here.\n\n- Tip 1\n- Tip 2');
    setMode('create');
    setMobilePane('detail');
  };

  const startEdit = (post: GuidePost) => {
    setDraftTitle(post.title);
    setDraftCategory(post.category);
    setDraftAuthor(post.author);
    setDraftPinned(post.pinned);
    setDraftContent(post.content);
    setSelectedId(post.id);
    setMode('edit');
    setMobilePane('detail');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    if (mode === 'create') {
      const created = addGuide({
        title: draftTitle.trim(),
        category: draftCategory,
        author: draftAuthor.trim() || 'Guild Member',
        pinned: draftPinned,
        content: draftContent,
      });
      setSelectedId(created.id);
      setMode('view');
    } else if (mode === 'edit' && activeGuide) {
      updateGuide(activeGuide.id, {
        title: draftTitle.trim(),
        category: draftCategory,
        author: draftAuthor.trim() || 'Guild Member',
        pinned: draftPinned,
        content: draftContent,
      });
      showToast(`Saved "${draftTitle.trim()}".`);
      setMode('view');
    }
  };

  return (
    <div className={`guide-page mobile-${mobilePane}`}>
      {/* Left Bulletin Sidebar */}
      <aside className="guide-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h1 style={{ margin: 0, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookOpen size={15} /> Guide &amp; Bulletin
          </h1>
        </div>

        <button type="button" className="btn btn-gold" style={{ width: '100%', height: 32, marginBottom: 10 }} onClick={startCreate}>
          <Plus size={13} /> New guide
        </button>

        <div style={{ position: 'relative', marginBottom: 8 }}>
          <Search
            size={13}
            style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--faint)' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 28 }}
            placeholder="Search guides..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="select"
          style={{ marginBottom: 10 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | GuideCategory)}
          aria-label="Filter guide category"
        >
          <option value="ALL">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <div className="guide-list">
          {filteredGuides.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--muted)', padding: '10px 4px' }}>
              No guides match your filter.
            </div>
          ) : (
            filteredGuides.map((g) => {
              const isSelected = mode !== 'create' && activeGuide?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  className={`guide-item ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedId(g.id);
                    setMode('view');
                    setMobilePane('detail');
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                    {g.pinned && <Pin size={11} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {g.title}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span>{g.category}</span>
                    <span className="num">{new Date(g.updatedAt).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Reader / Editor Pane */}
      <main className="guide-content">
        <div className="mobile-only-bar">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setMode('view');
              setMobilePane('list');
            }}
          >
            <ArrowLeft size={13} /> All guides
          </button>
        </div>

        {mode === 'create' || mode === 'edit' ? (
          <form onSubmit={handleSave} style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
                {mode === 'create' ? 'Create new guide' : 'Edit guide'}
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setMode('view')}>Cancel</button>
                <button type="submit" className="btn btn-gold">Save guide</button>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Title</label>
              <input
                className="input"
                required
                autoFocus
                placeholder="e.g. Saturday GvG Checklist"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
              />
            </div>

            <div className="guide-meta-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end' }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Category</label>
                <select
                  className="select"
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as GuideCategory)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>Author</label>
                <input
                  className="input"
                  placeholder="Your IGN"
                  value={draftAuthor}
                  onChange={(e) => setDraftAuthor(e.target.value)}
                />
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 6px', fontSize: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={draftPinned}
                  onChange={(e) => setDraftPinned(e.target.checked)}
                />
                Pin to top
              </label>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12, color: 'var(--muted)' }}>
                <span>Content</span>
                <span style={{ fontSize: 11 }}>Supports ## headings, - bullets, 1. lists, **bold**, and `code`</span>
              </div>
              <textarea
                className="textarea"
                rows={16}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                style={{ lineHeight: 1.55, resize: 'vertical' }}
              />
            </div>
          </form>
        ) : activeGuide ? (
          <article style={{ maxWidth: 740 }}>
            <div className="guide-article-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, borderBottom: '1px solid var(--border)', paddingBottom: 14, marginBottom: 18 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, fontSize: 12, color: 'var(--muted)' }}>
                  <span style={{ color: 'var(--accent)', fontWeight: 500 }}>{activeGuide.category}</span>
                  <span>·</span>
                  <span>By {activeGuide.author}</span>
                  <span>·</span>
                  <span className="num">Updated {new Date(activeGuide.updatedAt).toLocaleString()}</span>
                  {activeGuide.pinned && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--accent)' }}>
                      <Pin size={11} /> Pinned
                    </span>
                  )}
                </div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: 'var(--text)' }}>
                  {activeGuide.title}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${activeGuide.pinned ? 'btn-active' : ''}`}
                  onClick={() => updateGuide(activeGuide.id, { pinned: !activeGuide.pinned })}
                  title={activeGuide.pinned ? 'Unpin guide' : 'Pin guide to top'}
                >
                  <Pin size={12} /> {activeGuide.pinned ? 'Pinned' : 'Pin'}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => startEdit(activeGuide)}>
                  <Edit3 size={12} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    deleteGuide(activeGuide.id);
                    setSelectedId(null);
                    setMobilePane('list');
                  }}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>

            <div className="guide-body">
              {renderMarkdownLite(activeGuide.content)}
            </div>
          </article>
        ) : (
          <div style={{ maxWidth: 460, paddingTop: 40, color: 'var(--muted)' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 18, color: 'var(--text)' }}>No guides yet</h2>
            <p style={{ margin: '0 0 14px' }}>
              Publish newbie onboarding notes, GvG rules, or role reminders here. Everyone in your guild sees updates live.
            </p>
            <button type="button" className="btn btn-gold" onClick={startCreate}>
              <Plus size={13} /> Write first guide
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
