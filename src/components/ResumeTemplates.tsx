import React from 'react';
import { CandidateProfile, ResumeTemplateId } from '../types';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Github, 
  Linkedin, 
  ExternalLink,
  Plus,
  Trash2
} from 'lucide-react';

interface ResumeTemplateProps {
  profile: CandidateProfile;
  templateId: ResumeTemplateId;
  isEditing?: boolean;
  onUpdateProfile?: (updated: CandidateProfile) => void;
  innerRef?: React.RefObject<HTMLDivElement | null>;
}

export const ResumeTemplateDocument: React.FC<ResumeTemplateProps> = ({
  profile,
  templateId,
  isEditing = false,
  onUpdateProfile,
  innerRef
}) => {
  const updateField = (field: keyof CandidateProfile, value: any) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({ ...profile, [field]: value });
  };

  const updateExperienceBullet = (expIndex: number, bulletIndex: number, text: string) => {
    if (!onUpdateProfile) return;
    const newExp = [...profile.experience];
    newExp[expIndex].bullets[bulletIndex] = text;
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const addExperienceBullet = (expIndex: number) => {
    if (!onUpdateProfile) return;
    const newExp = [...profile.experience];
    newExp[expIndex].bullets.push('Accomplished [X] measured by [Y] by doing [Z]');
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const removeExperienceBullet = (expIndex: number, bulletIndex: number) => {
    if (!onUpdateProfile) return;
    const newExp = [...profile.experience];
    newExp[expIndex].bullets.splice(bulletIndex, 1);
    onUpdateProfile({ ...profile, experience: newExp });
  };

  // --- TEMPLATE 1: HARVARD CLASSIC ---
  if (templateId === 'harvard') {
    return (
      <div 
        ref={innerRef} 
        id="resume-document"
        className="w-full bg-white text-black font-serif p-8 sm:p-12 shadow-2xl rounded-sm print:shadow-none print:p-0 print:m-0"
        style={{ minHeight: '1056px', color: '#111' }}
      >
        {/* Header */}
        <div className="text-center pb-4 border-b border-black">
          {isEditing ? (
            <input 
              type="text" 
              value={profile.fullName} 
              onChange={(e) => updateField('fullName', e.target.value)}
              className="text-2xl font-bold uppercase tracking-wider text-center w-full focus:bg-amber-50 outline-none"
            />
          ) : (
            <h1 className="text-2xl font-bold uppercase tracking-wider">{profile.fullName}</h1>
          )}

          <div className="flex flex-wrap items-center justify-center gap-x-2 text-[11px] text-gray-800 mt-1 font-sans">
            <span>{profile.location}</span>
            <span>•</span>
            <span>{profile.phone}</span>
            <span>•</span>
            <span>{profile.email}</span>
            {profile.linkedin && (
              <>
                <span>•</span>
                <span>{profile.linkedin.replace(/^https?:\/\//i, '')}</span>
              </>
            )}
            {profile.github && (
              <>
                <span>•</span>
                <span>{profile.github.replace(/^https?:\/\//i, '')}</span>
              </>
            )}
          </div>
        </div>

        {/* Professional Summary */}
        {profile.summary && (
          <div className="mt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1.5 font-sans">
              Professional Summary
            </h2>
            {isEditing ? (
              <textarea
                value={profile.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                rows={2}
                className="w-full text-xs leading-relaxed focus:bg-amber-50 outline-none font-sans"
              />
            ) : (
              <p className="text-xs leading-relaxed text-gray-800 font-sans">{profile.summary}</p>
            )}
          </div>
        )}

        {/* Education */}
        <div className="mt-4">
          <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-2 font-sans">
            Education
          </h2>
          <div className="space-y-2">
            {profile.education?.map((edu, idx) => (
              <div key={idx} className="text-xs font-sans">
                <div className="flex justify-between font-bold">
                  <span>{edu.institution}</span>
                  <span>{edu.year}</span>
                </div>
                <div className="flex justify-between text-gray-700 italic">
                  <span>{edu.degree}</span>
                  {edu.details && <span>{edu.details}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Technical Skills */}
        <div className="mt-4">
          <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1.5 font-sans">
            Technical Skills
          </h2>
          <div className="text-xs text-gray-800 space-y-1 font-sans">
            <div>
              <span className="font-bold">Languages & Frameworks: </span>
              <span>{profile.skills?.technical?.join(', ')}</span>
            </div>
            <div>
              <span className="font-bold">Tools & Cloud Infrastructure: </span>
              <span>{profile.skills?.tools?.join(', ')}</span>
            </div>
            {profile.skills?.soft?.length > 0 && (
              <div>
                <span className="font-bold">Core Competencies: </span>
                <span>{profile.skills?.soft?.join(', ')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Experience */}
        <div className="mt-4">
          <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-2 font-sans">
            Professional Experience
          </h2>
          <div className="space-y-3 font-sans">
            {profile.experience?.map((exp, expIdx) => (
              <div key={expIdx} className="text-xs">
                <div className="flex justify-between font-bold">
                  <span>{exp.company}</span>
                  <span>{exp.period}</span>
                </div>
                <div className="flex justify-between text-gray-700 italic mb-1">
                  <span>{exp.role}</span>
                  <span>{exp.location}</span>
                </div>

                <ul className="list-disc ml-4 space-y-1 text-gray-800">
                  {exp.bullets?.map((b, bIdx) => (
                    <li key={bIdx} className="group relative">
                      {isEditing ? (
                        <div className="flex items-start gap-1">
                          <textarea
                            value={b}
                            onChange={(e) => updateExperienceBullet(expIdx, bIdx, e.target.value)}
                            rows={2}
                            className="w-full text-xs leading-normal focus:bg-amber-50 outline-none"
                          />
                          <button
                            onClick={() => removeExperienceBullet(expIdx, bIdx)}
                            className="text-red-500 hover:text-red-700 p-1 opacity-60 hover:opacity-100"
                            title="Delete bullet"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span>{b}</span>
                      )}
                    </li>
                  ))}
                </ul>

                {isEditing && (
                  <button
                    onClick={() => addExperienceBullet(expIdx)}
                    className="mt-1 text-[10px] text-indigo-600 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Achievement Bullet</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Featured Projects */}
        {profile.projects && profile.projects.length > 0 && (
          <div className="mt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-2 font-sans">
              Technical Projects
            </h2>
            <div className="space-y-2.5 font-sans">
              {profile.projects.map((proj, idx) => (
                <div key={idx} className="text-xs">
                  <div className="flex justify-between font-bold">
                    <span>
                      {proj.title}
                      {proj.tech && <span className="font-normal text-gray-600"> | {proj.tech.join(', ')}</span>}
                    </span>
                    {proj.link && (
                      <span className="text-blue-800 text-[10px] underline">{proj.link.replace(/^https?:\/\//i, '')}</span>
                    )}
                  </div>
                  <p className="text-gray-800 mt-0.5 text-xs">{proj.description}</p>
                  {proj.metrics && <p className="text-gray-700 italic text-[11px] mt-0.5">Key Impact: {proj.metrics}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- TEMPLATE 2: MODERN TECH / SILICON VALLEY ---
  if (templateId === 'modern') {
    return (
      <div 
        ref={innerRef} 
        id="resume-document"
        className="w-full bg-white text-slate-900 font-sans p-8 sm:p-12 shadow-2xl rounded-sm print:shadow-none print:p-0 print:m-0"
        style={{ minHeight: '1056px' }}
      >
        {/* Header */}
        <div className="border-b-2 border-indigo-600 pb-4 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            {isEditing ? (
              <input 
                type="text" 
                value={profile.fullName} 
                onChange={(e) => updateField('fullName', e.target.value)}
                className="text-2xl font-black tracking-tight text-slate-900 focus:bg-indigo-50 outline-none w-full sm:w-auto"
              />
            ) : (
              <h1 className="text-2xl font-black tracking-tight text-slate-900">{profile.fullName}</h1>
            )}
            <span className="text-xs font-bold text-indigo-600 tracking-wide uppercase">{profile.headline}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-indigo-500" />{profile.location}</span>
            <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-indigo-500" />{profile.phone}</span>
            <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-indigo-500" />{profile.email}</span>
            {profile.github && <span className="flex items-center gap-1"><Github className="w-3 h-3 text-indigo-500" />{profile.github.replace(/^https?:\/\//i, '')}</span>}
            {profile.linkedin && <span className="flex items-center gap-1"><Linkedin className="w-3 h-3 text-indigo-500" />{profile.linkedin.replace(/^https?:\/\//i, '')}</span>}
          </div>
        </div>

        {/* Summary */}
        {profile.summary && (
          <div className="mb-4">
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-100">
              {profile.summary}
            </p>
          </div>
        )}

        {/* Skills Grid */}
        <div className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1 mb-2">
            Core Competencies & Stack
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div>
              <span className="font-semibold text-slate-800">Technical Stack: </span>
              <span className="text-slate-600">{profile.skills?.technical?.join(' • ')}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-800">DevOps & Tooling: </span>
              <span className="text-slate-600">{profile.skills?.tools?.join(' • ')}</span>
            </div>
          </div>
        </div>

        {/* Experience */}
        <div className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1 mb-2">
            Experience & Achievements
          </h2>
          <div className="space-y-3">
            {profile.experience?.map((exp, expIdx) => (
              <div key={expIdx} className="text-xs">
                <div className="flex justify-between items-baseline font-bold text-slate-900">
                  <span className="text-sm">{exp.role} <span className="font-normal text-indigo-600">@ {exp.company}</span></span>
                  <span className="text-[11px] text-slate-500 font-mono">{exp.period}</span>
                </div>
                <div className="text-[11px] text-slate-500 mb-1.5">{exp.location}</div>

                <ul className="space-y-1 text-slate-700">
                  {exp.bullets?.map((b, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-1.5">
                      <span className="text-indigo-500 font-bold mt-0.5">›</span>
                      {isEditing ? (
                        <div className="flex-1 flex gap-1">
                          <textarea
                            value={b}
                            onChange={(e) => updateExperienceBullet(expIdx, bIdx, e.target.value)}
                            rows={2}
                            className="w-full text-xs focus:bg-indigo-50 outline-none p-1 border rounded border-slate-200"
                          />
                          <button onClick={() => removeExperienceBullet(expIdx, bIdx)} className="text-red-500 p-1">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="leading-snug">{b}</span>
                      )}
                    </li>
                  ))}
                </ul>

                {isEditing && (
                  <button
                    onClick={() => addExperienceBullet(expIdx)}
                    className="mt-1 text-[10px] text-indigo-600 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Bullet
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Projects */}
        {profile.projects && profile.projects.length > 0 && (
          <div className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1 mb-2">
              Featured Projects
            </h2>
            <div className="space-y-2">
              {profile.projects.map((proj, idx) => (
                <div key={idx} className="text-xs border-l-2 border-indigo-400 pl-2.5 py-0.5">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{proj.title}</span>
                    {proj.link && <span className="text-indigo-600 text-[11px]">{proj.link}</span>}
                  </div>
                  <p className="text-slate-600 text-xs mt-0.5">{proj.description}</p>
                  {proj.metrics && <div className="text-emerald-700 font-semibold text-[11px] mt-0.5">★ {proj.metrics}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1 mb-1.5">
            Education
          </h2>
          <div className="space-y-1">
            {profile.education?.map((edu, idx) => (
              <div key={idx} className="text-xs flex justify-between text-slate-800">
                <div>
                  <span className="font-bold">{edu.institution}</span> — <span>{edu.degree}</span>
                  {edu.details && <span className="text-slate-500 italic ml-1">({edu.details})</span>}
                </div>
                <span className="text-slate-500 font-mono text-[11px]">{edu.year}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- TEMPLATE 3: TECH SIDEBAR (TWO-COLUMN ENGINEERING) ---
  if (templateId === 'techsidebar') {
    return (
      <div 
        ref={innerRef} 
        id="resume-document"
        className="w-full bg-white text-slate-900 font-sans shadow-2xl rounded-sm print:shadow-none print:p-0 print:m-0 flex flex-col md:flex-row"
        style={{ minHeight: '1056px' }}
      >
        {/* Left Sidebar (35%) */}
        <div className="w-full md:w-[35%] bg-slate-100 p-6 sm:p-8 border-r border-slate-200 flex flex-col justify-between">
          <div>
            {/* Name & Title */}
            <div className="mb-6">
              {isEditing ? (
                <input 
                  type="text" 
                  value={profile.fullName} 
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="text-xl font-black text-slate-900 uppercase tracking-tight focus:bg-white outline-none w-full"
                />
              ) : (
                <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">{profile.fullName}</h1>
              )}
              <p className="text-xs font-bold text-indigo-600 mt-1">{profile.headline}</p>
            </div>

            {/* Contact Details */}
            <div className="mb-6 space-y-2 text-[11px] text-slate-700">
              <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-1">Contact</div>
              <div>{profile.location}</div>
              <div>{profile.email}</div>
              <div>{profile.phone}</div>
              {profile.github && <div className="text-indigo-600 truncate">{profile.github.replace(/^https?:\/\//i, '')}</div>}
              {profile.linkedin && <div className="text-indigo-600 truncate">{profile.linkedin.replace(/^https?:\/\//i, '')}</div>}
            </div>

            {/* Technical Skills */}
            <div className="mb-6">
              <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2">Technical Skills</div>
              <div className="flex flex-wrap gap-1">
                {profile.skills?.technical?.map((t, i) => (
                  <span key={i} className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Tools & DevOps */}
            <div className="mb-6">
              <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2">Tools & Cloud</div>
              <div className="flex flex-wrap gap-1">
                {profile.skills?.tools?.map((tool, i) => (
                  <span key={i} className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium">
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            {/* Education */}
            <div className="mb-4">
              <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2">Education</div>
              {profile.education?.map((edu, idx) => (
                <div key={idx} className="text-xs mb-2">
                  <div className="font-bold text-slate-900">{edu.degree}</div>
                  <div className="text-slate-600 text-[11px]">{edu.institution}</div>
                  <div className="text-slate-500 font-mono text-[10px]">{edu.year}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Main Column (65%) */}
        <div className="w-full md:w-[65%] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Summary */}
            {profile.summary && (
              <div className="mb-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
                  Executive Summary
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">{profile.summary}</p>
              </div>
            )}

            {/* Experience */}
            <div className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-1 mb-3">
                Experience
              </h2>
              <div className="space-y-4">
                {profile.experience?.map((exp, expIdx) => (
                  <div key={expIdx} className="text-xs">
                    <div className="flex justify-between items-baseline font-bold text-slate-900">
                      <span className="text-sm">{exp.role}</span>
                      <span className="text-[11px] text-slate-500 font-mono">{exp.period}</span>
                    </div>
                    <div className="text-indigo-600 font-semibold mb-1">{exp.company} • {exp.location}</div>
                    <ul className="list-disc ml-4 space-y-1 text-slate-700">
                      {exp.bullets?.map((b, bIdx) => (
                        <li key={bIdx} className="leading-snug">{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured Projects */}
            {profile.projects && profile.projects.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-1 mb-3">
                  Projects & Open Source
                </h2>
                <div className="space-y-3">
                  {profile.projects.map((proj, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{proj.title}</span>
                        {proj.link && <span className="text-indigo-600 text-[10px] underline">{proj.link}</span>}
                      </div>
                      <p className="text-slate-600 text-xs mt-0.5">{proj.description}</p>
                      {proj.metrics && <p className="text-emerald-700 font-semibold text-[11px] mt-0.5">Impact: {proj.metrics}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- TEMPLATE 4 & 5: EXECUTIVE MINIMALIST / DEFAULT ---
  return (
    <div 
      ref={innerRef} 
      id="resume-document"
      className="w-full bg-white text-slate-900 font-sans p-8 sm:p-12 shadow-2xl rounded-sm print:shadow-none print:p-0 print:m-0"
      style={{ minHeight: '1056px' }}
    >
      <div className="text-center pb-4 mb-4 border-b border-slate-300">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 uppercase">{profile.fullName}</h1>
        <p className="text-xs font-semibold text-slate-600 mt-1">{profile.headline}</p>
        <div className="flex flex-wrap justify-center gap-x-3 text-xs text-slate-600 mt-1.5">
          <span>{profile.location}</span>
          <span>•</span>
          <span>{profile.phone}</span>
          <span>•</span>
          <span>{profile.email}</span>
          {profile.github && <><span>•</span><span>{profile.github}</span></>}
          {profile.linkedin && <><span>•</span><span>{profile.linkedin}</span></>}
        </div>
      </div>

      {profile.summary && (
        <div className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Executive Summary
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">{profile.summary}</p>
        </div>
      )}

      <div className="mb-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-2">
          Experience
        </h2>
        <div className="space-y-3">
          {profile.experience?.map((exp, idx) => (
            <div key={idx} className="text-xs">
              <div className="flex justify-between font-bold text-slate-900">
                <span>{exp.company} — {exp.role}</span>
                <span className="text-slate-500 font-mono text-[11px]">{exp.period}</span>
              </div>
              <ul className="list-disc ml-4 space-y-1 text-slate-700 mt-1">
                {exp.bullets?.map((b, bIdx) => (
                  <li key={bIdx}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
          Core Skills
        </h2>
        <p className="text-xs text-slate-700">
          <span className="font-bold">Technical: </span> {profile.skills?.technical?.join(', ')}
        </p>
        <p className="text-xs text-slate-700 mt-1">
          <span className="font-bold">Tools & Cloud: </span> {profile.skills?.tools?.join(', ')}
        </p>
      </div>

      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
          Education
        </h2>
        {profile.education?.map((edu, idx) => (
          <div key={idx} className="text-xs flex justify-between text-slate-800">
            <span><strong>{edu.institution}</strong>, {edu.degree}</span>
            <span className="text-slate-500 font-mono text-[11px]">{edu.year}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
