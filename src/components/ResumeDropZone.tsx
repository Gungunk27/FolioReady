import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  Plus, 
  X, 
  Link as LinkIcon, 
  Briefcase, 
  CheckCircle, 
  ArrowRight,
  Zap,
  FolderGit2
} from 'lucide-react';
import { SAMPLE_RESUMES } from '../data/sampleResumes';
import { extractTextFromResumeFile } from '../lib/extractResumeFile';

interface ResumeDropZoneProps {
  resumeText: string;
  setResumeText: (text: string) => void;
  targetRoles: string[];
  setTargetRoles: (roles: string[]) => void;
  projectLinks: string[];
  setProjectLinks: (links: string[]) => void;
  onAnalyze: () => void;
  isLoading: boolean;
  onLoadSample: (sampleId: string) => void;
  onFileLoaded?: (extractedText: string) => void;
  onClearResume?: () => void;
}

const POPULAR_ROLES = [
  'Full Stack Engineer',
  'Senior Frontend Engineer',
  'Backend Engineer',
  'AI / Machine Learning Engineer',
  'DevOps / Cloud Engineer',
  'Product Manager',
  'UI/UX Design Engineer'
];

export const ResumeDropZone: React.FC<ResumeDropZoneProps> = ({
  resumeText,
  setResumeText,
  targetRoles,
  setTargetRoles,
  projectLinks,
  setProjectLinks,
  onAnalyze,
  isLoading,
  onLoadSample,
  onFileLoaded,
  onClearResume,
}) => {
  const [roleInput, setRoleInput] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddRole = (roleToAdd?: string) => {
    const role = (roleToAdd || roleInput).trim();
    if (role && !targetRoles.includes(role)) {
      setTargetRoles([...targetRoles, role]);
      if (!roleToAdd) setRoleInput('');
    }
  };

  const handleRemoveRole = (roleToRemove: string) => {
    setTargetRoles(targetRoles.filter(r => r !== roleToRemove));
  };

  const handleAddLink = () => {
    let link = linkInput.trim();
    if (link) {
      if (!/^https?:\/\//i.test(link)) {
        link = 'https://' + link;
      }
      if (!projectLinks.includes(link)) {
        setProjectLinks([...projectLinks, link]);
        setLinkInput('');
      }
    }
  };

  const handleRemoveLink = (linkToRemove: string) => {
    setProjectLinks(projectLinks.filter(l => l !== linkToRemove));
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      e.target.value = '';
      void processFile(selected);
    }
  };

  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setFileNotice(null);
    setUploadedFileName(file.name);
    setIsExtractingFile(true);
    try {
      const extracted = await extractTextFromResumeFile(file);
      if (onFileLoaded) {
        onFileLoaded(extracted);
      } else {
        setResumeText(extracted);
      }
    } catch (err: any) {
      setUploadedFileName(null);
      setFileNotice(err?.message || `Unable to extract text from "${file.name}". Please paste your resume text below.`);
    } finally {
      setIsExtractingFile(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6">
      {/* Hero Intro */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-4">
          Drop Your Resume.{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
            Launch Your Portfolio & Land The Job.
          </span>
        </h1>
        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
          Generate a customized portfolio site, calculate real-time ATS keyword match scores, optimize your LinkedIn profile, and practice interviews with free AI mock sessions and Prep Bank quizzes.
        </p>

        {/* 1-Click Samples Switcher */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Quick Test Samples:
          </span>
          {SAMPLE_RESUMES.map((sample) => (
            <button
              key={sample.id}
              onClick={() => onLoadSample(sample.id)}
              className="text-xs px-3 py-1 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-indigo-500/60 hover:bg-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>{sample.name}</span>
              <span className="text-[10px] text-indigo-400 bg-indigo-950/60 px-1.5 py-0.2 rounded">
                {sample.id === 'fullstack' ? 'Full Stack' : sample.id === 'aiml' ? 'AI / ML' : 'Frontend UI'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Dropzone & Resume text (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-white">Drop Resume</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400 font-mono">
                  {resumeText ? `${resumeText.trim().split(/\s+/).filter(Boolean).length} words` : 'Empty'}
                </span>
                {resumeText && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onClearResume) {
                        onClearResume();
                      } else {
                        setResumeText('');
                      }
                      setUploadedFileName(null);
                      setFileNotice(null);
                    }}
                    className="text-xs text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {fileNotice && (
              <div className="mb-3 p-3 rounded-lg bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200">
                {fileNotice}
              </div>
            )}

            {/* Drag & Drop Box */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.pdf,.docx,.doc,.md"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center mb-3">
                {isExtractingFile ? (
                  <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>
              <p className="text-sm font-semibold text-slate-200">
                {isExtractingFile
                  ? `Extracting resume text from ${uploadedFileName}...`
                  : uploadedFileName
                  ? `Loaded: ${uploadedFileName} (Click or drop to replace)`
                  : 'Click or drag & drop your resume file'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports .pdf, .docx, .doc, .txt, .md files or paste resume text directly below
              </p>
            </div>

            {/* Or Paste Textarea */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Or Paste Resume Content Directly:
              </label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your work experience, education, skills, and summary here..."
                rows={9}
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono leading-relaxed resize-y"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Target Roles & Project Links (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Target Roles Box */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <Briefcase className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-bold text-white">Target Roles</h2>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              What specific job positions are you applying for? This tunes your ATS scoring and mock interviews.
            </p>

            {/* Input */}
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRole();
                  }
                }}
                placeholder="e.g. Senior Frontend Engineer"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => handleAddRole()}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {/* Active Tags */}
            <div className="flex flex-wrap gap-1.5 mb-4 min-h-[32px]">
              {targetRoles.map((role) => (
                <span
                  key={role}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-medium"
                >
                  <span>{role}</span>
                  <button
                    onClick={() => handleRemoveRole(role)}
                    className="hover:text-red-400 p-0.5 rounded cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {targetRoles.length === 0 && (
                <span className="text-xs text-slate-500 italic">No roles selected yet. Click suggestions below:</span>
              )}
            </div>

            {/* Quick Suggestions */}
            <div>
              <p className="text-[11px] font-medium text-slate-500 mb-1.5">Common Roles:</p>
              <div className="flex flex-wrap gap-1">
                {POPULAR_ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => handleAddRole(role)}
                    disabled={targetRoles.includes(role)}
                    className={`text-[11px] px-2 py-0.5 rounded-md border transition-all ${
                      targetRoles.includes(role)
                        ? 'opacity-40 border-slate-800 text-slate-600 cursor-default'
                        : 'border-slate-800 hover:border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200 cursor-pointer'
                    }`}
                  >
                    + {role}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Project Links Box */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-white">Project Links</h2>
              </div>
              {projectLinks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setProjectLinks([])}
                  className="text-[11px] text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Optional: Add your GitHub repositories or live demo URLs. Only links you add here (or projects written in your resume) appear in your portfolio.
            </p>

            <div className="flex gap-2 mb-3">
              <div className="relative flex-1">
                <LinkIcon className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLink();
                    }
                  }}
                  placeholder="https://github.com/username/project"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                onClick={handleAddLink}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {/* List of project links */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {projectLinks.map((link) => (
                <div
                  key={link}
                  className="flex items-center justify-between text-xs bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-300"
                >
                  <span className="truncate max-w-[280px] font-mono text-[11px] text-cyan-300">
                    {link}
                  </span>
                  <button
                    onClick={() => handleRemoveLink(link)}
                    className="text-slate-500 hover:text-red-400 ml-2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {projectLinks.length === 0 && (
                <p className="text-xs text-slate-500 italic py-2">
                  No project links added yet. You can paste GitHub URLs or live app links.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Big Action Submit Button */}
      <div className="mt-10 text-center">
        <button
          onClick={onAnalyze}
          disabled={isLoading || !resumeText.trim()}
          className={`relative group inline-flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-sm sm:text-base text-white shadow-2xl transition-all ${
            isLoading || !resumeText.trim()
              ? 'opacity-50 cursor-not-allowed bg-slate-800'
              : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:via-violet-500 hover:to-pink-500 shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] cursor-pointer'
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Analyzing Resume & Building Portfolio...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-indigo-200" />
              <span>Generate Portfolio & Full Job Readiness Suite</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>

        <p className="text-xs text-slate-500 mt-3">
          Generates live interactive website, ATS match analysis, LinkedIn summary, and free mock interview questions in seconds.
        </p>
      </div>
    </div>
  );
};
