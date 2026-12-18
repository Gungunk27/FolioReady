import React, { useState } from 'react';
import { 
  Palette, 
  Smartphone, 
  Tablet, 
  Monitor, 
  Download, 
  Share2, 
  ExternalLink, 
  Edit3, 
  Check, 
  Sparkles,
  Globe,
  Code,
  FileDown
} from 'lucide-react';
import { CandidateProfile, PortfolioThemeId } from '../types';
import { PortfolioThemeView } from './PortfolioThemes';

interface PortfolioStudioProps {
  profile: CandidateProfile;
  setProfile: React.Dispatch<React.SetStateAction<CandidateProfile | null>>;
  onOpenPublicView: () => void;
  onNavigateToPdf?: () => void;
}

const CommaTagsInput: React.FC<{
  items: string[];
  onChange: (items: string[]) => void;
  className?: string;
}> = ({ items, onChange, className }) => {
  const [draft, setDraft] = useState((items || []).join(', '));
  const [focused, setFocused] = useState(false);

  React.useEffect(() => {
    if (!focused) setDraft((items || []).join(', '));
  }, [items, focused]);

  const parse = (raw: string) => raw.split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <input
      type="text"
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange(parse(e.target.value));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parse(draft);
        setDraft(parsed.join(', '));
        onChange(parsed);
      }}
      className={className}
    />
  );
};

export const PortfolioStudio: React.FC<PortfolioStudioProps> = ({
  profile,
  setProfile,
  onOpenPublicView,
  onNavigateToPdf
}) => {
  const [theme, setTheme] = useState<PortfolioThemeId>('obsidian');
  const [deviceView, setDeviceView] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleExportHtml = () => {
    const safeName = profile.fullName?.trim() || 'Portfolio';
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeName} - Portfolio</title>
  ${profile.headline ? `<meta name="description" content="${profile.headline}">` : ''}
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
  <nav class="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-800">
    <div class="font-extrabold text-xl tracking-tight text-white">${safeName}</div>
    ${profile.email ? `<a href="mailto:${profile.email}" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold">Contact</a>` : ''}
  </nav>

  <header class="max-w-4xl mx-auto px-6 py-20 text-center">
    ${profile.location ? `<div class="inline-block px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-4">${profile.location}</div>` : ''}
    <h1 class="text-4xl sm:text-6xl font-black tracking-tight text-white mb-6">${safeName}</h1>
    ${profile.headline ? `<p class="text-lg sm:text-xl font-medium text-indigo-300 max-w-2xl mx-auto mb-6">${profile.headline}</p>` : ''}
    ${profile.summary ? `<p class="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed mb-8">${profile.summary}</p>` : ''}
    <div class="flex justify-center gap-4">
      ${profile.github ? `<a href="${profile.github}" class="px-4 py-2 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-xl">GitHub</a>` : ''}
      ${profile.linkedin ? `<a href="${profile.linkedin}" class="px-4 py-2 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-xl">LinkedIn</a>` : ''}
      ${profile.email ? `<a href="mailto:${profile.email}" class="px-5 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl">Email Me</a>` : ''}
    </div>
  </header>

  ${(profile.projects || []).length > 0 ? `<section class="max-w-4xl mx-auto px-6 py-12">
    <h2 class="text-2xl font-bold mb-6 text-white">Projects</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${(profile.projects || []).map(p => `
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
          <div class="flex justify-between items-start mb-2">
            <h3 class="font-bold text-white text-base">${p.title}</h3>
            ${p.link ? `<a href="${p.link}" target="_blank" class="text-indigo-400 text-xs">View ↗</a>` : ''}
          </div>
          ${p.description ? `<p class="text-slate-400 text-xs mb-4 leading-relaxed">${p.description}</p>` : ''}
          ${p.metrics ? `<div class="text-[11px] text-emerald-400 font-semibold mb-3">★ ${p.metrics}</div>` : ''}
          ${(p.tech || []).length > 0 ? `<div class="flex flex-wrap gap-1.5">
            ${(p.tech || []).map(t => `<span class="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded">${t}</span>`).join('')}
          </div>` : ''}
        </div>
      `).join('')}
    </div>
  </section>` : ''}

  ${(profile.experience || []).length > 0 ? `<section class="max-w-4xl mx-auto px-6 py-12">
    <h2 class="text-2xl font-bold mb-6 text-white">Experience</h2>
    <div class="space-y-6">
      ${(profile.experience || []).map(exp => `
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
          <div class="flex justify-between items-center mb-2">
            <h3 class="font-bold text-white text-base">${exp.role}</h3>
            ${exp.period ? `<span class="text-slate-400 text-xs font-mono">${exp.period}</span>` : ''}
          </div>
          ${exp.company ? `<p class="text-indigo-400 text-xs font-semibold mb-3">${exp.company}</p>` : ''}
          ${(exp.bullets || []).length > 0 ? `<ul class="space-y-1.5 text-xs text-slate-300">
            ${(exp.bullets || []).map(b => `<li class="flex items-start gap-2"><span class="text-indigo-400 font-bold">›</span><span>${b}</span></li>`).join('')}
          </ul>` : ''}
        </div>
      `).join('')}
    </div>
  </section>` : ''}

  <footer class="max-w-4xl mx-auto px-6 py-12 text-center text-xs text-slate-600 border-t border-slate-800">
    © ${new Date().getFullYear()} ${safeName} • Generated by FolioReady
  </footer>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName.toLowerCase().replace(/\s+/g, '-')}-portfolio.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const themesList: { id: PortfolioThemeId; name: string; tag: string; color: string }[] = [
    { id: 'obsidian', name: 'Obsidian Neo', tag: 'Sleek Dark & Tech Glow', color: 'from-indigo-600 to-violet-600' },
    { id: 'minimalist', name: 'Minimalist Clean', tag: 'Airy & Monochrome Slate', color: 'from-slate-700 to-slate-900' },
    { id: 'emerald', name: 'Emerald Terminal', tag: 'Hacker & Monospace Green', color: 'from-emerald-600 to-teal-700' },
    { id: 'sunset', name: 'Sunset Studio', tag: 'Warm Rose & Amber Glass', color: 'from-orange-500 to-rose-600' },
    { id: 'executive', name: 'Executive Navy', tag: 'High-Trust Blue Leadership', color: 'from-blue-700 to-cyan-700' },
  ];

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6">
      {/* Studio Control Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Theme Selector */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 shrink-0 mr-1">
            <Palette className="w-4 h-4 text-indigo-400" />
            Theme:
          </span>
          {themesList.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                theme === t.id
                  ? 'bg-slate-800 text-white border border-indigo-500 shadow-sm'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${t.color}`} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        {/* Center: Device Screen View Toggles */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setDeviceView('desktop')}
            className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
              deviceView === 'desktop' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Desktop View"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeviceView('tablet')}
            className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
              deviceView === 'tablet' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Tablet View (768px)"
          >
            <Tablet className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeviceView('mobile')}
            className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
              deviceView === 'mobile' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Mobile View (390px)"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer transition-all"
          >
            <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
            <span>{isEditing ? 'Close Edit' : 'Edit Content'}</span>
          </button>

          {onNavigateToPdf && (
            <button
              onClick={onNavigateToPdf}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
              title="Build and export formatted PDF Resume"
            >
              <FileDown className="w-3.5 h-3.5 text-amber-400" />
              <span>PDF Resume</span>
            </button>
          )}

          <button
            onClick={handleExportHtml}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer transition-all"
            title="Download complete standalone HTML file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export HTML</span>
          </button>

          <button
            onClick={onOpenPublicView}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all shadow-md shadow-emerald-600/20"
            title="Open in full browser window"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Full View</span>
          </button>
        </div>
      </div>

      {/* Quick Edit Panel Drawer */}
      {isEditing && (
        <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 mb-6 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h3 className="font-bold text-sm text-white">Edit Full Portfolio Data</h3>
            </div>
            <span className="text-xs text-slate-400">Edits sync to Portfolio, PDF Resume & Cloud</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Full Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Headline</label>
              <input
                type="text"
                value={profile.headline}
                onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Email</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Phone</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Location</label>
              <input
                type="text"
                value={profile.location}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">LinkedIn URL / ID</label>
              <input
                type="text"
                value={profile.linkedin}
                onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/your-id"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">GitHub URL</label>
              <input
                type="text"
                value={profile.github}
                onChange={(e) => setProfile({ ...profile, github: e.target.value })}
                placeholder="https://github.com/your-handle"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Technical Skills (comma-separated)</label>
              <CommaTagsInput
                items={profile.skills?.technical || []}
                onChange={(technical) =>
                  setProfile({
                    ...profile,
                    skills: { ...profile.skills, technical },
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Tools (comma-separated)</label>
              <CommaTagsInput
                items={profile.skills?.tools || []}
                onChange={(tools) =>
                  setProfile({
                    ...profile,
                    skills: { ...profile.skills, tools },
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Soft Skills (comma-separated)</label>
              <CommaTagsInput
                items={profile.skills?.soft || []}
                onChange={(soft) =>
                  setProfile({
                    ...profile,
                    skills: { ...profile.skills, soft },
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Portfolio / Website URL</label>
              <input
                type="text"
                value={profile.portfolioUrl || ''}
                onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
                placeholder="https://yoursite.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-400 mb-1">Summary / Bio</label>
              <textarea
                value={profile.summary}
                onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Projects ({(profile.projects || []).length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    projects: [
                      ...(profile.projects || []),
                      { title: '', description: '', tech: [], link: '', metrics: '' },
                    ],
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold cursor-pointer"
              >
                + Add Project
              </button>
            </div>
            {(profile.projects || []).length > 0 && (
              <div className="space-y-2">
                {(profile.projects || []).map((proj, pIdx) => (
                  <div
                    key={pIdx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={proj.title}
                      placeholder="Project title"
                      onChange={(e) => {
                        const next = [...(profile.projects || [])];
                        next[pIdx] = { ...next[pIdx], title: e.target.value };
                        setProfile({ ...profile, projects: next });
                      }}
                      className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={proj.link}
                      placeholder="https://github.com/..."
                      onChange={(e) => {
                        const next = [...(profile.projects || [])];
                        next[pIdx] = { ...next[pIdx], link: e.target.value };
                        setProfile({ ...profile, projects: next });
                      }}
                      className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={proj.description}
                      placeholder="Short description"
                      onChange={(e) => {
                        const next = [...(profile.projects || [])];
                        next[pIdx] = { ...next[pIdx], description: e.target.value };
                        setProfile({ ...profile, projects: next });
                      }}
                      className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setProfile({
                          ...profile,
                          projects: (profile.projects || []).filter((_, i) => i !== pIdx),
                        })
                      }
                      className="md:col-span-1 text-xs text-red-400 hover:text-red-300 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800 text-xs text-slate-400">
            <span>Want to edit Experience, Projects, and Education directly inside your resume layout?</span>
            {onNavigateToPdf && (
              <button
                type="button"
                onClick={onNavigateToPdf}
                className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-semibold cursor-pointer"
              >
                Open Full Template Editor in PDF Resume
              </button>
            )}
          </div>
        </div>
      )}

      {/* Simulated Device Frame Container */}
      <div className="flex justify-center transition-all duration-300">
        <div
          className={`transition-all duration-300 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl ${
            deviceView === 'desktop'
              ? 'w-full'
              : deviceView === 'tablet'
              ? 'w-[768px] max-w-full'
              : 'w-[390px] max-w-full'
          }`}
        >
          {/* Browser / Device Chrome Header */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1 text-[11px] font-mono text-slate-400 truncate max-w-[280px]">
              https://folioready.dev/{profile.fullName.toLowerCase().replace(/\s+/g, '-')}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                <span>{copiedLink ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Actual Rendered Portfolio Theme */}
          <div className="max-h-[820px] overflow-y-auto">
            <PortfolioThemeView profile={profile} theme={theme} />
          </div>
        </div>
      </div>
    </div>
  );
};
