import React, { useState, useEffect } from 'react';
import { CandidateProfile, ResumeTemplateId } from '../types';
import {
  Mail,
  Phone,
  MapPin,
  Github,
  Linkedin,
  Plus,
  Trash2,
} from 'lucide-react';

interface ResumeTemplateProps {
  profile: CandidateProfile;
  templateId: ResumeTemplateId;
  isEditing?: boolean;
  onUpdateProfile?: (updated: CandidateProfile) => void;
  innerRef?: React.RefObject<HTMLDivElement | null>;
}

interface CommaListInputProps {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  className?: string;
}

const CommaListInput: React.FC<CommaListInputProps> = ({
  items,
  onChange,
  placeholder,
  className = '',
}) => {
  const [draft, setDraft] = useState((items || []).join(', '));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft((items || []).join(', '));
    }
  }, [items, focused]);

  const parseItems = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <input
      type="text"
      value={draft}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const val = e.target.value;
        setDraft(val);
        onChange(parseItems(val));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseItems(draft);
        setDraft(parsed.join(', '));
        onChange(parsed);
      }}
      className={className}
    />
  );
};

export const ResumeTemplateDocument: React.FC<ResumeTemplateProps> = ({
  profile,
  templateId,
  isEditing = false,
  onUpdateProfile,
  innerRef,
}) => {
  const updateField = (field: keyof CandidateProfile, value: any) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({ ...profile, [field]: value });
  };

  const updateSkillCategory = (category: 'technical' | 'tools' | 'soft', items: string[]) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      skills: {
        technical: profile.skills?.technical || [],
        tools: profile.skills?.tools || [],
        soft: profile.skills?.soft || [],
        [category]: items,
      },
    });
  };

  const updateExperienceField = (
    expIndex: number,
    field: 'company' | 'role' | 'period' | 'location',
    value: string
  ) => {
    if (!onUpdateProfile) return;
    const newExp = (profile.experience || []).map((exp, idx) =>
      idx === expIndex ? { ...exp, [field]: value } : exp
    );
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const addExperience = () => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      experience: [
        ...(profile.experience || []),
        { company: '', role: '', period: '', location: '', bullets: [''] },
      ],
    });
  };

  const removeExperience = (expIndex: number) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      experience: (profile.experience || []).filter((_, i) => i !== expIndex),
    });
  };

  const updateExperienceBullet = (expIndex: number, bulletIndex: number, text: string) => {
    if (!onUpdateProfile) return;
    const newExp = (profile.experience || []).map((exp, idx) => {
      if (idx !== expIndex) return exp;
      const bullets = [...(exp.bullets || [])];
      bullets[bulletIndex] = text;
      return { ...exp, bullets };
    });
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const addExperienceBullet = (expIndex: number) => {
    if (!onUpdateProfile) return;
    const newExp = (profile.experience || []).map((exp, idx) =>
      idx === expIndex ? { ...exp, bullets: [...(exp.bullets || []), ''] } : exp
    );
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const removeExperienceBullet = (expIndex: number, bulletIndex: number) => {
    if (!onUpdateProfile) return;
    const newExp = (profile.experience || []).map((exp, idx) =>
      idx === expIndex
        ? { ...exp, bullets: (exp.bullets || []).filter((_, bIdx) => bIdx !== bulletIndex) }
        : exp
    );
    onUpdateProfile({ ...profile, experience: newExp });
  };

  const updateEducationField = (
    eduIndex: number,
    field: 'institution' | 'degree' | 'year' | 'details',
    value: string
  ) => {
    if (!onUpdateProfile) return;
    const newEdu = (profile.education || []).map((edu, idx) =>
      idx === eduIndex ? { ...edu, [field]: value } : edu
    );
    onUpdateProfile({ ...profile, education: newEdu });
  };

  const addEducation = () => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      education: [
        ...(profile.education || []),
        { institution: '', degree: '', year: '', details: '' },
      ],
    });
  };

  const removeEducation = (eduIndex: number) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      education: (profile.education || []).filter((_, i) => i !== eduIndex),
    });
  };

  const updateProjectField = (
    projIndex: number,
    field: 'title' | 'description' | 'link' | 'metrics' | 'tech',
    value: any
  ) => {
    if (!onUpdateProfile) return;
    const newProjects = (profile.projects || []).map((proj, idx) =>
      idx === projIndex ? { ...proj, [field]: value } : proj
    );
    onUpdateProfile({ ...profile, projects: newProjects });
  };

  const addProject = () => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      projects: [
        ...(profile.projects || []),
        { title: '', description: '', tech: [], link: '', metrics: '' },
      ],
    });
  };

  const removeProject = (projIndex: number) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...profile,
      projects: (profile.projects || []).filter((_, i) => i !== projIndex),
    });
  };

  const contactItems = [
    profile.location,
    profile.phone,
    profile.email,
    profile.linkedin ? profile.linkedin.replace(/^https?:\/\//i, '') : '',
    profile.github ? profile.github.replace(/^https?:\/\//i, '') : '',
  ].filter(Boolean);

  const hasTechSkills = (profile.skills?.technical?.length || 0) > 0;
  const hasTools = (profile.skills?.tools?.length || 0) > 0;
  const hasSoftSkills = (profile.skills?.soft?.length || 0) > 0;
  const hasAnySkills = hasTechSkills || hasTools || hasSoftSkills;
  const hasExperience = (profile.experience?.length || 0) > 0;
  const hasEducation = (profile.education?.length || 0) > 0;
  const hasProjects = (profile.projects?.length || 0) > 0;

  const editContactGrid = (highlightClass: string) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 mt-2 text-left font-sans">
      <input
        type="text"
        value={profile.location || ''}
        onChange={(e) => updateField('location', e.target.value)}
        placeholder="Location (e.g. Bengaluru, India)"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
      <input
        type="text"
        value={profile.phone || ''}
        onChange={(e) => updateField('phone', e.target.value)}
        placeholder="Phone number"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
      <input
        type="email"
        value={profile.email || ''}
        onChange={(e) => updateField('email', e.target.value)}
        placeholder="Email address"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
      <input
        type="text"
        value={profile.linkedin || ''}
        onChange={(e) => updateField('linkedin', e.target.value)}
        placeholder="LinkedIn URL"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
      <input
        type="text"
        value={profile.github || ''}
        onChange={(e) => updateField('github', e.target.value)}
        placeholder="GitHub URL"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
      <input
        type="text"
        value={profile.headline || ''}
        onChange={(e) => updateField('headline', e.target.value)}
        placeholder="Headline / Role title"
        className={`text-[11px] px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
      />
    </div>
  );

  const editSkillsBlock = (highlightClass: string) => (
    <div className="space-y-2 text-xs font-sans">
      <div>
        <label className="font-bold block text-[11px] text-slate-700 mb-0.5">
          Technical Skills (comma-separated):
        </label>
        <CommaListInput
          items={profile.skills?.technical || []}
          onChange={(items) => updateSkillCategory('technical', items)}
          placeholder="e.g. React, TypeScript, Python, SQL"
          className={`w-full text-xs px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
        />
      </div>
      <div>
        <label className="font-bold block text-[11px] text-slate-700 mb-0.5">
          Tools & Infrastructure (comma-separated):
        </label>
        <CommaListInput
          items={profile.skills?.tools || []}
          onChange={(items) => updateSkillCategory('tools', items)}
          placeholder="e.g. Git, Docker, AWS, Figma"
          className={`w-full text-xs px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
        />
      </div>
      <div>
        <label className="font-bold block text-[11px] text-slate-700 mb-0.5">
          Core Competencies / Soft Skills (comma-separated):
        </label>
        <CommaListInput
          items={profile.skills?.soft || []}
          onChange={(items) => updateSkillCategory('soft', items)}
          placeholder="e.g. Leadership, Agile Delivery"
          className={`w-full text-xs px-2 py-1 border border-slate-300 rounded ${highlightClass} outline-none`}
        />
      </div>
    </div>
  );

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
            <>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Full Name"
                className="text-2xl font-bold uppercase tracking-wider text-center w-full border border-slate-300 rounded px-2 py-1 focus:bg-amber-50 outline-none"
              />
              {editContactGrid('focus:bg-amber-50')}
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold uppercase tracking-wider">{profile.fullName}</h1>
              {contactItems.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-x-2 text-[11px] text-gray-800 mt-1 font-sans">
                  {contactItems.map((item, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span>•</span>}
                      <span>{item}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Professional Summary */}
        {(profile.summary || isEditing) && (
          <div className="mt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1.5 font-sans">
              Professional Summary
            </h2>
            {isEditing ? (
              <textarea
                value={profile.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                rows={3}
                placeholder="Write a concise professional summary..."
                className="w-full text-xs leading-relaxed border border-slate-300 rounded p-2 focus:bg-amber-50 outline-none font-sans"
              />
            ) : (
              <p className="text-xs leading-relaxed text-gray-800 font-sans">{profile.summary}</p>
            )}
          </div>
        )}

        {/* Education */}
        {(hasEducation || isEditing) && (
          <div className="mt-4">
            <div className="flex items-center justify-between border-b border-black pb-0.5 mb-2 font-sans">
              <h2 className="text-xs font-bold uppercase tracking-wider">Education</h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addEducation}
                  className="text-[10px] text-indigo-700 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Education
                </button>
              )}
            </div>
            <div className="space-y-2 font-sans">
              {profile.education?.map((edu, idx) => (
                <div key={idx} className="text-xs">
                  {isEditing ? (
                    <div className="p-2 border border-slate-200 rounded space-y-1.5 bg-amber-50/30">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) => updateEducationField(idx, 'institution', e.target.value)}
                          placeholder="Institution / University"
                          className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => updateEducationField(idx, 'year', e.target.value)}
                          placeholder="Year (e.g. 2020 - 2024)"
                          className="w-36 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeEducation(idx)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Remove education"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => updateEducationField(idx, 'degree', e.target.value)}
                          placeholder="Degree / Major"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={edu.details || ''}
                          onChange={(e) => updateEducationField(idx, 'details', e.target.value)}
                          placeholder="GPA / Honors / Details (optional)"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between font-bold">
                        <span>{edu.institution}</span>
                        {edu.year && <span>{edu.year}</span>}
                      </div>
                      {(edu.degree || edu.details) && (
                        <div className="flex justify-between text-gray-700 italic">
                          <span>{edu.degree}</span>
                          {edu.details && <span>{edu.details}</span>}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Technical Skills */}
        {(hasAnySkills || isEditing) && (
          <div className="mt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 mb-1.5 font-sans">
              Technical Skills
            </h2>
            {isEditing ? (
              editSkillsBlock('focus:bg-amber-50')
            ) : (
              <div className="text-xs text-gray-800 space-y-1 font-sans">
                {hasTechSkills && (
                  <div>
                    <span className="font-bold">Languages & Frameworks: </span>
                    <span>{profile.skills.technical.join(', ')}</span>
                  </div>
                )}
                {hasTools && (
                  <div>
                    <span className="font-bold">Tools & Cloud Infrastructure: </span>
                    <span>{profile.skills.tools.join(', ')}</span>
                  </div>
                )}
                {hasSoftSkills && (
                  <div>
                    <span className="font-bold">Core Competencies: </span>
                    <span>{profile.skills.soft.join(', ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Experience */}
        {(hasExperience || isEditing) && (
          <div className="mt-4">
            <div className="flex items-center justify-between border-b border-black pb-0.5 mb-2 font-sans">
              <h2 className="text-xs font-bold uppercase tracking-wider">Professional Experience</h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addExperience}
                  className="text-[10px] text-indigo-700 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Role
                </button>
              )}
            </div>
            <div className="space-y-3 font-sans">
              {profile.experience?.map((exp, expIdx) => (
                <div key={expIdx} className={`text-xs ${isEditing ? 'p-2.5 border border-slate-200 rounded bg-amber-50/20' : ''}`}>
                  {isEditing ? (
                    <div className="space-y-1.5 mb-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperienceField(expIdx, 'company', e.target.value)}
                          placeholder="Company"
                          className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={exp.period}
                          onChange={(e) => updateExperienceField(expIdx, 'period', e.target.value)}
                          placeholder="Period (e.g. 2023 - Present)"
                          className="w-36 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeExperience(expIdx)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Remove role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => updateExperienceField(expIdx, 'role', e.target.value)}
                          placeholder="Role / Job Title"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => updateExperienceField(expIdx, 'location', e.target.value)}
                          placeholder="Location"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between font-bold">
                        <span>{exp.company}</span>
                        <span>{exp.period}</span>
                      </div>
                      <div className="flex justify-between text-gray-700 italic mb-1">
                        <span>{exp.role}</span>
                        <span>{exp.location}</span>
                      </div>
                    </>
                  )}

                  <ul className="list-disc ml-4 space-y-1 text-gray-800">
                    {exp.bullets?.map((b, bIdx) => (
                      <li key={bIdx} className="group relative">
                        {isEditing ? (
                          <div className="flex items-start gap-1">
                            <textarea
                              value={b}
                              onChange={(e) => updateExperienceBullet(expIdx, bIdx, e.target.value)}
                              rows={2}
                              placeholder="Describe achievement & measurable outcome..."
                              className="w-full text-xs leading-normal border border-slate-300 rounded p-1 bg-white focus:bg-amber-50 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeExperienceBullet(expIdx, bIdx)}
                              className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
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
                      type="button"
                      onClick={() => addExperienceBullet(expIdx)}
                      className="mt-1.5 text-[10px] text-indigo-700 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Bullet</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Featured Projects */}
        {(hasProjects || isEditing) && (
          <div className="mt-4">
            <div className="flex items-center justify-between border-b border-black pb-0.5 mb-2 font-sans">
              <h2 className="text-xs font-bold uppercase tracking-wider">Technical Projects</h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addProject}
                  className="text-[10px] text-indigo-700 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Project
                </button>
              )}
            </div>
            <div className="space-y-2.5 font-sans">
              {profile.projects?.map((proj, idx) => (
                <div key={idx} className="text-xs">
                  {isEditing ? (
                    <div className="p-2.5 border border-slate-200 rounded space-y-1.5 bg-amber-50/20">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={proj.title}
                          onChange={(e) => updateProjectField(idx, 'title', e.target.value)}
                          placeholder="Project Title"
                          className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={proj.link}
                          onChange={(e) => updateProjectField(idx, 'link', e.target.value)}
                          placeholder="URL / GitHub link"
                          className="w-44 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeProject(idx)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Remove project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <CommaListInput
                        items={proj.tech || []}
                        onChange={(items) => updateProjectField(idx, 'tech', items)}
                        placeholder="Technologies (comma-separated)"
                        className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <textarea
                        value={proj.description}
                        onChange={(e) => updateProjectField(idx, 'description', e.target.value)}
                        rows={2}
                        placeholder="Project description"
                        className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={proj.metrics || ''}
                        onChange={(e) => updateProjectField(idx, 'metrics', e.target.value)}
                        placeholder="Key impact / metrics (optional)"
                        className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between font-bold">
                        <span>
                          {proj.title}
                          {proj.tech && proj.tech.length > 0 && (
                            <span className="font-normal text-gray-600"> | {proj.tech.join(', ')}</span>
                          )}
                        </span>
                        {proj.link && (
                          <span className="text-blue-800 text-[10px] underline">{proj.link.replace(/^https?:\/\//i, '')}</span>
                        )}
                      </div>
                      {proj.description && <p className="text-gray-800 mt-0.5 text-xs">{proj.description}</p>}
                      {proj.metrics && <p className="text-gray-700 italic text-[11px] mt-0.5">Key Impact: {proj.metrics}</p>}
                    </>
                  )}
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
          {isEditing ? (
            <>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Full Name"
                className="text-2xl font-black tracking-tight text-slate-900 border border-slate-300 rounded px-2 py-1 focus:bg-indigo-50 outline-none w-full"
              />
              {editContactGrid('focus:bg-indigo-50')}
            </>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{profile.fullName}</h1>
                {profile.headline && (
                  <span className="text-xs font-bold text-indigo-600 tracking-wide uppercase">{profile.headline}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                {profile.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-indigo-500" />{profile.location}</span>}
                {profile.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-indigo-500" />{profile.phone}</span>}
                {profile.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-indigo-500" />{profile.email}</span>}
                {profile.github && <span className="flex items-center gap-1"><Github className="w-3 h-3 text-indigo-500" />{profile.github.replace(/^https?:\/\//i, '')}</span>}
                {profile.linkedin && <span className="flex items-center gap-1"><Linkedin className="w-3 h-3 text-indigo-500" />{profile.linkedin.replace(/^https?:\/\//i, '')}</span>}
              </div>
            </>
          )}
        </div>

        {/* Summary */}
        {(profile.summary || isEditing) && (
          <div className="mb-4">
            {isEditing ? (
              <textarea
                value={profile.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                rows={3}
                placeholder="Professional summary..."
                className="w-full text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-300 focus:bg-indigo-50 outline-none"
              />
            ) : (
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded border border-slate-100">
                {profile.summary}
              </p>
            )}
          </div>
        )}

        {/* Skills Grid */}
        {(hasTechSkills || hasTools || hasSoftSkills || isEditing) && (
          <div className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1 mb-2">
              Core Competencies & Stack
            </h2>
            {isEditing ? (
              editSkillsBlock('focus:bg-indigo-50')
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {hasTechSkills && (
                  <div>
                    <span className="font-semibold text-slate-800">Technical Stack: </span>
                    <span className="text-slate-600">{profile.skills.technical.join(' • ')}</span>
                  </div>
                )}
                {hasTools && (
                  <div>
                    <span className="font-semibold text-slate-800">DevOps & Tooling: </span>
                    <span className="text-slate-600">{profile.skills.tools.join(' • ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Experience */}
        {(hasExperience || isEditing) && (
          <div className="mb-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1 mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Experience & Achievements
              </h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addExperience}
                  className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Role
                </button>
              )}
            </div>
            <div className="space-y-3">
              {profile.experience?.map((exp, expIdx) => (
                <div key={expIdx} className={`text-xs ${isEditing ? 'p-2.5 border border-slate-200 rounded bg-slate-50/60' : ''}`}>
                  {isEditing ? (
                    <div className="space-y-1.5 mb-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => updateExperienceField(expIdx, 'role', e.target.value)}
                          placeholder="Role / Title"
                          className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperienceField(expIdx, 'company', e.target.value)}
                          placeholder="Company"
                          className="flex-1 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeExperience(expIdx)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Remove role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={exp.period}
                          onChange={(e) => updateExperienceField(expIdx, 'period', e.target.value)}
                          placeholder="Period"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => updateExperienceField(expIdx, 'location', e.target.value)}
                          placeholder="Location"
                          className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-baseline font-bold text-slate-900">
                        <span className="text-sm">{exp.role} {exp.company && <span className="font-normal text-indigo-600">@ {exp.company}</span>}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{exp.period}</span>
                      </div>
                      {exp.location && <div className="text-[11px] text-slate-500 mb-1.5">{exp.location}</div>}
                    </>
                  )}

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
                              placeholder="Achievement bullet..."
                              className="w-full text-xs focus:bg-indigo-50 outline-none p-1 border rounded border-slate-300 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => removeExperienceBullet(expIdx, bIdx)}
                              className="text-red-500 p-1 cursor-pointer"
                            >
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
                      type="button"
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
        )}

        {/* Projects */}
        {(hasProjects || isEditing) && (
          <div className="mb-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1 mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Featured Projects
              </h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addProject}
                  className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Project
                </button>
              )}
            </div>
            <div className="space-y-2">
              {profile.projects?.map((proj, idx) => (
                <div key={idx} className="text-xs border-l-2 border-indigo-400 pl-2.5 py-0.5">
                  {isEditing ? (
                    <div className="space-y-1.5 bg-slate-50 p-2 rounded border border-slate-200">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={proj.title}
                          onChange={(e) => updateProjectField(idx, 'title', e.target.value)}
                          placeholder="Project title"
                          className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <input
                          type="text"
                          value={proj.link}
                          onChange={(e) => updateProjectField(idx, 'link', e.target.value)}
                          placeholder="Link URL"
                          className="w-40 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeProject(idx)}
                          className="text-red-500 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        value={proj.description}
                        onChange={(e) => updateProjectField(idx, 'description', e.target.value)}
                        rows={2}
                        placeholder="Project description"
                        className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={proj.metrics || ''}
                        onChange={(e) => updateProjectField(idx, 'metrics', e.target.value)}
                        placeholder="Impact / metrics (optional)"
                        className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{proj.title}</span>
                        {proj.link && <span className="text-indigo-600 text-[11px]">{proj.link}</span>}
                      </div>
                      {proj.description && <p className="text-slate-600 text-xs mt-0.5">{proj.description}</p>}
                      {proj.metrics && <div className="text-emerald-700 font-semibold text-[11px] mt-0.5">★ {proj.metrics}</div>}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {(hasEducation || isEditing) && (
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-1 mb-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Education
              </h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={addEducation}
                  className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Education
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {profile.education?.map((edu, idx) => (
                <div key={idx} className="text-xs text-slate-800">
                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-1.5 bg-slate-50 p-2 rounded border border-slate-200 items-center">
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => updateEducationField(idx, 'institution', e.target.value)}
                        placeholder="Institution"
                        className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateEducationField(idx, 'degree', e.target.value)}
                        placeholder="Degree"
                        className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) => updateEducationField(idx, 'year', e.target.value)}
                        placeholder="Year"
                        className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={edu.details || ''}
                          onChange={(e) => updateEducationField(idx, 'details', e.target.value)}
                          placeholder="Details"
                          className="flex-1 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeEducation(idx)}
                          className="text-red-500 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between">
                      <div>
                        <span className="font-bold">{edu.institution}</span>
                        {edu.degree && <> — <span>{edu.degree}</span></>}
                        {edu.details && <span className="text-slate-500 italic ml-1">({edu.details})</span>}
                      </div>
                      {edu.year && <span className="text-slate-500 font-mono text-[11px]">{edu.year}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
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
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Full Name"
                    className="text-xl font-black text-slate-900 uppercase tracking-tight border border-slate-300 rounded px-2 py-1 bg-white outline-none w-full"
                  />
                  <input
                    type="text"
                    value={profile.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    placeholder="Headline / Role"
                    className="text-xs font-bold text-indigo-600 border border-slate-300 rounded px-2 py-1 bg-white outline-none w-full"
                  />
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">{profile.fullName}</h1>
                  {profile.headline && <p className="text-xs font-bold text-indigo-600 mt-1">{profile.headline}</p>}
                </>
              )}
            </div>

            {/* Contact Details */}
            {(contactItems.length > 0 || isEditing) && (
              <div className="mb-6 space-y-2 text-[11px] text-slate-700">
                <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-1">Contact</div>
                {isEditing ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={profile.location || ''}
                      onChange={(e) => updateField('location', e.target.value)}
                      placeholder="Location"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    />
                    <input
                      type="email"
                      value={profile.email || ''}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="Email"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    />
                    <input
                      type="text"
                      value={profile.phone || ''}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="Phone"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    />
                    <input
                      type="text"
                      value={profile.github || ''}
                      onChange={(e) => updateField('github', e.target.value)}
                      placeholder="GitHub URL"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    />
                    <input
                      type="text"
                      value={profile.linkedin || ''}
                      onChange={(e) => updateField('linkedin', e.target.value)}
                      placeholder="LinkedIn URL"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                    />
                  </div>
                ) : (
                  <>
                    {profile.location && <div>{profile.location}</div>}
                    {profile.email && <div>{profile.email}</div>}
                    {profile.phone && <div>{profile.phone}</div>}
                    {profile.github && <div className="text-indigo-600 truncate">{profile.github.replace(/^https?:\/\//i, '')}</div>}
                    {profile.linkedin && <div className="text-indigo-600 truncate">{profile.linkedin.replace(/^https?:\/\//i, '')}</div>}
                  </>
                )}
              </div>
            )}

            {/* Technical Skills */}
            {(hasTechSkills || isEditing) && (
              <div className="mb-6">
                <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2">Technical Skills</div>
                {isEditing ? (
                  <CommaListInput
                    items={profile.skills?.technical || []}
                    onChange={(items) => updateSkillCategory('technical', items)}
                    placeholder="Comma-separated technical skills"
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                  />
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {profile.skills.technical.map((t, i) => (
                      <span key={i} className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tools & DevOps */}
            {(hasTools || isEditing) && (
              <div className="mb-6">
                <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2">Tools & Cloud</div>
                {isEditing ? (
                  <CommaListInput
                    items={profile.skills?.tools || []}
                    onChange={(items) => updateSkillCategory('tools', items)}
                    placeholder="Comma-separated tools"
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px] outline-none"
                  />
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {profile.skills.tools.map((tool, i) => (
                      <span key={i} className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium">
                        {tool}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Education */}
            {(hasEducation || isEditing) && (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider">Education</div>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={addEducation}
                      className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  )}
                </div>
                {profile.education?.map((edu, idx) => (
                  <div key={idx} className="text-xs mb-2">
                    {isEditing ? (
                      <div className="bg-white p-2 rounded border border-slate-300 space-y-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={edu.degree}
                            onChange={(e) => updateEducationField(idx, 'degree', e.target.value)}
                            placeholder="Degree"
                            className="flex-1 text-[11px] font-bold px-1.5 py-0.5 border border-slate-200 rounded outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeEducation(idx)}
                            className="text-red-500 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) => updateEducationField(idx, 'institution', e.target.value)}
                          placeholder="Institution"
                          className="w-full text-[11px] px-1.5 py-0.5 border border-slate-200 rounded outline-none"
                        />
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => updateEducationField(idx, 'year', e.target.value)}
                          placeholder="Year"
                          className="w-full text-[11px] px-1.5 py-0.5 border border-slate-200 rounded outline-none"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="font-bold text-slate-900">{edu.degree}</div>
                        <div className="text-slate-600 text-[11px]">{edu.institution}</div>
                        {edu.year && <div className="text-slate-500 font-mono text-[10px]">{edu.year}</div>}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Main Column (65%) */}
        <div className="w-full md:w-[65%] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Summary */}
            {(profile.summary || isEditing) && (
              <div className="mb-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-1 mb-2">
                  Executive Summary
                </h2>
                {isEditing ? (
                  <textarea
                    value={profile.summary}
                    onChange={(e) => updateField('summary', e.target.value)}
                    rows={3}
                    placeholder="Write your summary..."
                    className="w-full text-xs text-slate-700 leading-relaxed border border-slate-300 rounded p-2 outline-none"
                  />
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed">{profile.summary}</p>
                )}
              </div>
            )}

            {/* Experience */}
            {(hasExperience || isEditing) && (
              <div className="mb-6">
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1 mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Experience</h2>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={addExperience}
                      className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Role
                    </button>
                  )}
                </div>
                <div className="space-y-4">
                  {profile.experience?.map((exp, expIdx) => (
                    <div key={expIdx} className="text-xs">
                      {isEditing ? (
                        <div className="space-y-1.5 mb-2 p-2 bg-slate-50 border border-slate-200 rounded">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={exp.role}
                              onChange={(e) => updateExperienceField(expIdx, 'role', e.target.value)}
                              placeholder="Role"
                              className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                            <input
                              type="text"
                              value={exp.period}
                              onChange={(e) => updateExperienceField(expIdx, 'period', e.target.value)}
                              placeholder="Period"
                              className="w-32 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeExperience(expIdx)}
                              className="text-red-500 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={exp.company}
                              onChange={(e) => updateExperienceField(expIdx, 'company', e.target.value)}
                              placeholder="Company"
                              className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                            <input
                              type="text"
                              value={exp.location}
                              onChange={(e) => updateExperienceField(expIdx, 'location', e.target.value)}
                              placeholder="Location"
                              className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between items-baseline font-bold text-slate-900">
                            <span className="text-sm">{exp.role}</span>
                            {exp.period && <span className="text-[11px] text-slate-500 font-mono">{exp.period}</span>}
                          </div>
                          {(exp.company || exp.location) && (
                            <div className="text-indigo-600 font-semibold mb-1">
                              {[exp.company, exp.location].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </>
                      )}

                      <ul className="list-disc ml-4 space-y-1 text-slate-700">
                        {exp.bullets?.map((b, bIdx) => (
                          <li key={bIdx} className="leading-snug">
                            {isEditing ? (
                              <div className="flex items-start gap-1">
                                <textarea
                                  value={b}
                                  onChange={(e) => updateExperienceBullet(expIdx, bIdx, e.target.value)}
                                  rows={2}
                                  placeholder="Achievement bullet..."
                                  className="w-full text-xs border border-slate-300 rounded p-1 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeExperienceBullet(expIdx, bIdx)}
                                  className="text-red-500 p-1 cursor-pointer"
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
                          type="button"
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
            )}

            {/* Featured Projects */}
            {(hasProjects || isEditing) && (
              <div>
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1 mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Projects & Open Source
                  </h2>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={addProject}
                      className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Project
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  {profile.projects?.map((proj, idx) => (
                    <div key={idx} className="text-xs">
                      {isEditing ? (
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={proj.title}
                              onChange={(e) => updateProjectField(idx, 'title', e.target.value)}
                              placeholder="Project title"
                              className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                            <input
                              type="text"
                              value={proj.link}
                              onChange={(e) => updateProjectField(idx, 'link', e.target.value)}
                              placeholder="Link URL"
                              className="w-36 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeProject(idx)}
                              className="text-red-500 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <textarea
                            value={proj.description}
                            onChange={(e) => updateProjectField(idx, 'description', e.target.value)}
                            rows={2}
                            placeholder="Description"
                            className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                          />
                          <input
                            type="text"
                            value={proj.metrics || ''}
                            onChange={(e) => updateProjectField(idx, 'metrics', e.target.value)}
                            placeholder="Impact (optional)"
                            className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between font-bold text-slate-900">
                            <span>{proj.title}</span>
                            {proj.link && <span className="text-indigo-600 text-[10px] underline">{proj.link}</span>}
                          </div>
                          {proj.description && <p className="text-slate-600 text-xs mt-0.5">{proj.description}</p>}
                          {proj.metrics && <p className="text-emerald-700 font-semibold text-[11px] mt-0.5">Impact: {proj.metrics}</p>}
                        </>
                      )}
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

  // --- TEMPLATE 4: EXECUTIVE MINIMALIST / DEFAULT ---
  return (
    <div
      ref={innerRef}
      id="resume-document"
      className="w-full bg-white text-slate-900 font-sans p-8 sm:p-12 shadow-2xl rounded-sm print:shadow-none print:p-0 print:m-0"
      style={{ minHeight: '1056px' }}
    >
      <div className="text-center pb-4 mb-4 border-b border-slate-300">
        {isEditing ? (
          <>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="Full Name"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 uppercase text-center w-full border border-slate-300 rounded px-2 py-1 focus:bg-indigo-50 outline-none"
            />
            {editContactGrid('focus:bg-indigo-50')}
          </>
        ) : (
          <>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 uppercase">{profile.fullName}</h1>
            {profile.headline && <p className="text-xs font-semibold text-slate-600 mt-1">{profile.headline}</p>}
            {contactItems.length > 0 && (
              <div className="flex flex-wrap justify-center gap-x-3 text-xs text-slate-600 mt-1.5">
                {contactItems.map((item, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span>•</span>}
                    <span>{item}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {(profile.summary || isEditing) && (
        <div className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Executive Summary
          </h2>
          {isEditing ? (
            <textarea
              value={profile.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              rows={3}
              placeholder="Write your executive summary..."
              className="w-full text-xs text-slate-700 leading-relaxed border border-slate-300 rounded p-2 focus:bg-indigo-50 outline-none"
            />
          ) : (
            <p className="text-xs text-slate-700 leading-relaxed">{profile.summary}</p>
          )}
        </div>
      )}

      {(hasExperience || isEditing) && (
        <div className="mb-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Experience</h2>
            {isEditing && (
              <button
                type="button"
                onClick={addExperience}
                className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Role
              </button>
            )}
          </div>
          <div className="space-y-3">
            {profile.experience?.map((exp, idx) => (
              <div key={idx} className={`text-xs ${isEditing ? 'p-2.5 border border-slate-200 rounded bg-slate-50/60' : ''}`}>
                {isEditing ? (
                  <div className="space-y-1.5 mb-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateExperienceField(idx, 'company', e.target.value)}
                        placeholder="Company"
                        className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateExperienceField(idx, 'role', e.target.value)}
                        placeholder="Role"
                        className="flex-1 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) => updateExperienceField(idx, 'period', e.target.value)}
                        placeholder="Period"
                        className="w-32 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeExperience(idx)}
                        className="text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{[exp.company, exp.role].filter(Boolean).join(' — ')}</span>
                    {exp.period && <span className="text-slate-500 font-mono text-[11px]">{exp.period}</span>}
                  </div>
                )}

                <ul className="list-disc ml-4 space-y-1 text-slate-700 mt-1">
                  {exp.bullets?.map((b, bIdx) => (
                    <li key={bIdx}>
                      {isEditing ? (
                        <div className="flex items-start gap-1">
                          <textarea
                            value={b}
                            onChange={(e) => updateExperienceBullet(idx, bIdx, e.target.value)}
                            rows={2}
                            placeholder="Achievement bullet..."
                            className="w-full text-xs border border-slate-300 rounded p-1 bg-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeExperienceBullet(idx, bIdx)}
                            className="text-red-500 p-1 cursor-pointer"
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
                    type="button"
                    onClick={() => addExperienceBullet(idx)}
                    className="mt-1 text-[10px] text-indigo-600 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Bullet
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(hasTechSkills || hasTools || hasSoftSkills || isEditing) && (
        <div className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-0.5 mb-1.5">
            Core Skills
          </h2>
          {isEditing ? (
            editSkillsBlock('focus:bg-indigo-50')
          ) : (
            <>
              {hasTechSkills && (
                <p className="text-xs text-slate-700">
                  <span className="font-bold">Technical: </span> {profile.skills.technical.join(', ')}
                </p>
              )}
              {hasTools && (
                <p className="text-xs text-slate-700 mt-1">
                  <span className="font-bold">Tools & Cloud: </span> {profile.skills.tools.join(', ')}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {(hasProjects || isEditing) && (
        <div className="mb-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Projects</h2>
            {isEditing && (
              <button
                type="button"
                onClick={addProject}
                className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Project
              </button>
            )}
          </div>
          <div className="space-y-2">
            {profile.projects?.map((proj, idx) => (
              <div key={idx} className="text-xs">
                {isEditing ? (
                  <div className="p-2 border border-slate-200 rounded bg-slate-50/60 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => updateProjectField(idx, 'title', e.target.value)}
                        placeholder="Project title"
                        className="flex-1 font-bold text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <input
                        type="text"
                        value={proj.link}
                        onChange={(e) => updateProjectField(idx, 'link', e.target.value)}
                        placeholder="Link URL"
                        className="w-40 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeProject(idx)}
                        className="text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={proj.description}
                      onChange={(e) => updateProjectField(idx, 'description', e.target.value)}
                      rows={2}
                      placeholder="Project description"
                      className="w-full text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{proj.title}</span>
                      {proj.link && <span className="text-slate-600 text-[11px]">{proj.link}</span>}
                    </div>
                    {proj.description && <p className="text-slate-700 text-xs">{proj.description}</p>}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(hasEducation || isEditing) && (
        <div>
          <div className="flex items-center justify-between border-b border-slate-300 pb-0.5 mb-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">Education</h2>
            {isEditing && (
              <button
                type="button"
                onClick={addEducation}
                className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Education
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {profile.education?.map((edu, idx) => (
              <div key={idx} className="text-xs text-slate-800">
                {isEditing ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-2 border border-slate-200 rounded bg-slate-50/60 items-center">
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => updateEducationField(idx, 'institution', e.target.value)}
                      placeholder="Institution"
                      className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                    />
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => updateEducationField(idx, 'degree', e.target.value)}
                      placeholder="Degree"
                      className="text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) => updateEducationField(idx, 'year', e.target.value)}
                        placeholder="Year"
                        className="flex-1 text-xs px-2 py-1 border border-slate-300 rounded bg-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeEducation(idx)}
                        className="text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span>
                      <strong>{edu.institution}</strong>
                      {edu.degree ? `, ${edu.degree}` : ''}
                    </span>
                    {edu.year && <span className="text-slate-500 font-mono text-[11px]">{edu.year}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
