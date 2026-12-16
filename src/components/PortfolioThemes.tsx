import React from 'react';
import { 
  Github, 
  Linkedin, 
  Mail, 
  ExternalLink, 
  MapPin, 
  Calendar, 
  ArrowUpRight, 
  Sparkles, 
  Terminal, 
  Award,
  Layers,
  CheckCircle2,
  FolderGit2
} from 'lucide-react';
import { CandidateProfile, PortfolioThemeId } from '../types';

interface PortfolioThemeProps {
  profile: CandidateProfile;
  theme: PortfolioThemeId;
  onContactClick?: () => void;
}

export const PortfolioThemeView: React.FC<PortfolioThemeProps> = ({
  profile,
  theme,
  onContactClick
}) => {
  // Theme-specific styles config
  const themeStyles = {
    obsidian: {
      wrapper: 'bg-slate-950 text-slate-100 font-sans',
      card: 'bg-slate-900/80 border border-slate-800/80 shadow-xl backdrop-blur-sm',
      heroGradient: 'bg-gradient-to-r from-indigo-400 via-violet-300 to-pink-400 bg-clip-text text-transparent',
      accentBadge: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
      pill: 'bg-slate-800 text-slate-300 border border-slate-700',
      buttonPrimary: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25',
      buttonSecondary: 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700',
      sectionTitle: 'text-2xl font-bold tracking-tight text-white',
      accentColor: 'indigo'
    },
    minimalist: {
      wrapper: 'bg-slate-50 text-slate-900 font-sans',
      card: 'bg-white border border-slate-200 shadow-sm',
      heroGradient: 'text-slate-950 font-black',
      accentBadge: 'bg-slate-200 text-slate-800 border border-slate-300',
      pill: 'bg-slate-100 text-slate-700 border border-slate-200',
      buttonPrimary: 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm',
      buttonSecondary: 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300',
      sectionTitle: 'text-2xl font-semibold tracking-tight text-slate-900',
      accentColor: 'slate'
    },
    emerald: {
      wrapper: 'bg-zinc-950 text-emerald-100 font-mono',
      card: 'bg-zinc-900/90 border border-emerald-500/20 shadow-xl',
      heroGradient: 'bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent',
      accentBadge: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30',
      pill: 'bg-zinc-900 text-emerald-300 border border-emerald-900/60',
      buttonPrimary: 'bg-emerald-600 hover:bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/20',
      buttonSecondary: 'bg-zinc-900 hover:bg-zinc-800 text-emerald-300 border border-emerald-800/60',
      sectionTitle: 'text-xl font-bold text-emerald-300 flex items-center gap-2',
      accentColor: 'emerald'
    },
    sunset: {
      wrapper: 'bg-slate-950 text-orange-50 font-sans',
      card: 'bg-slate-900/90 border border-orange-500/20 shadow-xl shadow-orange-950/20',
      heroGradient: 'bg-gradient-to-r from-orange-400 via-rose-400 to-amber-300 bg-clip-text text-transparent',
      accentBadge: 'bg-orange-500/10 text-orange-400 border border-orange-500/20',
      pill: 'bg-slate-800/80 text-orange-200 border border-orange-900/40',
      buttonPrimary: 'bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-400 hover:to-rose-400 text-white font-semibold shadow-lg shadow-orange-500/20',
      buttonSecondary: 'bg-slate-900 hover:bg-slate-800 text-orange-100 border border-orange-800/40',
      sectionTitle: 'text-2xl font-bold text-white',
      accentColor: 'orange'
    },
    executive: {
      wrapper: 'bg-[#0b1329] text-slate-100 font-sans',
      card: 'bg-[#101b3b]/90 border border-blue-900/40 shadow-xl',
      heroGradient: 'bg-gradient-to-r from-blue-200 via-cyan-200 to-slate-100 bg-clip-text text-transparent',
      accentBadge: 'bg-blue-500/10 text-blue-300 border border-blue-500/30',
      pill: 'bg-[#14234c] text-blue-200 border border-blue-800/40',
      buttonPrimary: 'bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-lg shadow-blue-600/30',
      buttonSecondary: 'bg-[#14234c] hover:bg-[#1a2f66] text-blue-100 border border-blue-700/50',
      sectionTitle: 'text-2xl font-bold tracking-tight text-white',
      accentColor: 'blue'
    }
  }[theme];

  const displayName = profile.fullName?.trim() || 'Portfolio';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'P';

  return (
    <div className={`w-full min-h-screen ${themeStyles.wrapper} transition-colors duration-300`}>
      {/* Portfolio Top Bar */}
      <nav className="w-full border-b border-inherit/20 px-6 py-4 flex items-center justify-between sticky top-0 z-20 backdrop-blur-md bg-inherit/90">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center font-bold text-white shadow-sm">
            {initials}
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight">{displayName}</span>
            {profile.headline && (
              <div className="text-[11px] opacity-75 truncate max-w-[240px]">{profile.headline}</div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${themeStyles.buttonPrimary} flex items-center gap-1.5 transition-all`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Me</span>
            </a>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-6 pt-16 pb-14 text-center">
        {profile.location && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-6">
            <span className="text-xs opacity-75 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {profile.location}
            </span>
          </div>
        )}

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-6">
          <span className={themeStyles.heroGradient}>{displayName}</span>
        </h1>

        {profile.headline && (
          <p className="text-base sm:text-xl font-medium opacity-90 max-w-2xl mx-auto mb-6 leading-snug">
            {profile.headline}
          </p>
        )}

        {profile.summary && (
          <p className="text-sm sm:text-base opacity-75 max-w-2xl mx-auto leading-relaxed mb-8">
            {profile.summary}
          </p>
        )}

        {/* Hero Links & Actions */}
        {(profile.github || profile.linkedin || profile.email) && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {profile.github && (
              <a
                href={profile.github}
                target="_blank"
                rel="noreferrer"
                className={`px-4 py-2 rounded-xl text-xs font-medium ${themeStyles.buttonSecondary} flex items-center gap-2 transition-all`}
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
                <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
            )}

            {profile.linkedin && (
              <a
                href={profile.linkedin}
                target="_blank"
                rel="noreferrer"
                className={`px-4 py-2 rounded-xl text-xs font-medium ${themeStyles.buttonSecondary} flex items-center gap-2 transition-all`}
              >
                <Linkedin className="w-4 h-4" />
                <span>LinkedIn</span>
                <ArrowUpRight className="w-3 h-3 opacity-60" />
              </a>
            )}

            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className={`px-5 py-2 rounded-xl text-xs font-semibold ${themeStyles.buttonPrimary} flex items-center gap-2 transition-all`}
              >
                <Mail className="w-4 h-4" />
                <span>Get in Touch</span>
              </a>
            )}
          </div>
        )}
      </section>

      {/* Featured Projects Section */}
      {profile.projects && profile.projects.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 py-12">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <FolderGit2 className="w-5 h-5 opacity-80" />
              <h2 className={themeStyles.sectionTitle}>Projects</h2>
            </div>
            <span className="text-xs font-mono opacity-60">
              {profile.projects.length} {profile.projects.length === 1 ? 'Project' : 'Projects'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profile.projects.map((proj, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-6 flex flex-col justify-between ${themeStyles.card} hover:scale-[1.01] transition-transform duration-200 group`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-bold text-base group-hover:text-indigo-400 transition-colors">
                      {proj.title}
                    </h3>
                    {proj.link && (
                      <a
                        href={proj.link}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-white/10 transition-all"
                        title="Open project link"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {proj.description && (
                    <p className="text-xs opacity-80 leading-relaxed mb-4">
                      {proj.description}
                    </p>
                  )}

                  {proj.metrics && (
                    <div className="mb-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <Sparkles className="w-3 h-3" />
                      <span>{proj.metrics}</span>
                    </div>
                  )}
                </div>

                {proj.tech && proj.tech.length > 0 && (
                  <div>
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-inherit/20">
                      {proj.tech.map((t) => (
                        <span
                          key={t}
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${themeStyles.pill}`}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Experience Timeline */}
      {profile.experience && profile.experience.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 py-12">
          <div className="mb-8">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 opacity-80" />
              <h2 className={themeStyles.sectionTitle}>Experience</h2>
            </div>
          </div>

          <div className="space-y-6">
            {profile.experience.map((exp, idx) => (
              <div key={idx} className={`rounded-2xl p-6 ${themeStyles.card}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
                  <div>
                    <h3 className="font-bold text-base text-inherit">{exp.role}</h3>
                    {exp.company && <p className="text-xs font-semibold text-indigo-400">{exp.company}</p>}
                  </div>
                  {(exp.period || exp.location) && (
                    <div className="flex items-center gap-2 text-xs opacity-70 font-mono">
                      {exp.period && (
                        <>
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{exp.period}</span>
                        </>
                      )}
                      {exp.location && <span>{exp.period ? `• ${exp.location}` : exp.location}</span>}
                    </div>
                  )}
                </div>

                {exp.bullets && exp.bullets.length > 0 && (
                  <ul className="space-y-2 mt-4">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="text-xs opacity-85 leading-relaxed flex items-start gap-2">
                        <span className="text-indigo-400 mt-1 font-bold">›</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Skills Matrix */}
      {((profile.skills?.technical?.length || 0) > 0 ||
        (profile.skills?.tools?.length || 0) > 0 ||
        (profile.skills?.soft?.length || 0) > 0) && (
        <section className="max-w-5xl mx-auto px-6 py-12">
          <div className="mb-8">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 opacity-80" />
              <h2 className={themeStyles.sectionTitle}>Skills</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(profile.skills?.technical?.length || 0) > 0 && (
              <div className={`rounded-2xl p-6 ${themeStyles.card}`}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-4 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Technical Skills
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.technical.map((skill) => (
                    <span
                      key={skill}
                      className={`text-xs px-2.5 py-1 rounded-lg ${themeStyles.pill} font-medium`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(profile.skills?.tools?.length || 0) > 0 && (
              <div className={`rounded-2xl p-6 ${themeStyles.card}`}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-4 flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  Tools
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.tools.map((tool) => (
                    <span
                      key={tool}
                      className={`text-xs px-2.5 py-1 rounded-lg ${themeStyles.pill} font-medium`}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(profile.skills?.soft?.length || 0) > 0 && (
              <div className={`rounded-2xl p-6 ${themeStyles.card}`}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-pink-400 mb-4 flex items-center gap-2">
                  <Award className="w-3.5 h-3.5" />
                  Soft Skills
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.soft.map((s) => (
                    <span
                      key={s}
                      className={`text-xs px-2.5 py-1 rounded-lg ${themeStyles.pill} font-medium`}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Education */}
      {profile.education && profile.education.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 py-8">
          <div className="mb-6">
            <h2 className={themeStyles.sectionTitle}>Education</h2>
          </div>
          <div className="space-y-4">
            {profile.education.map((edu, idx) => (
              <div key={idx} className={`rounded-xl p-5 ${themeStyles.card} flex flex-col sm:flex-row sm:items-center justify-between`}>
                <div>
                  <h3 className="font-bold text-sm">{edu.degree}</h3>
                  <p className="text-xs opacity-75">{edu.institution}</p>
                  {edu.details && <p className="text-xs opacity-60 mt-1 italic">{edu.details}</p>}
                </div>
                <span className="text-xs opacity-60 font-mono mt-2 sm:mt-0">{edu.year}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-inherit/20 text-center">
        <p className="text-xs opacity-60">
          Designed & Built with FolioReady • {profile.fullName} • All Rights Reserved
        </p>
      </footer>
    </div>
  );
};
