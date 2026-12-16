import React, { useState, useRef } from 'react';
import { 
  Download, 
  Printer, 
  Sparkles, 
  Edit3, 
  Eye, 
  Save, 
  Cloud, 
  Check, 
  FileText, 
  RotateCcw,
  LogIn,
  Layers,
  Zap,
  HelpCircle
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { CandidateProfile, ResumeTemplateId, AtsAnalysis } from '../types';
import { ResumeTemplateDocument } from './ResumeTemplates';
import { saveResumeToCloud, loadUserResumes } from '../lib/firebase';
import { User } from 'firebase/auth';

interface PdfResumeStudioProps {
  profile: CandidateProfile;
  setProfile: React.Dispatch<React.SetStateAction<CandidateProfile | null>>;
  atsAnalysis: AtsAnalysis | null;
  currentUser: User | null;
  onSignIn: () => void;
}

export const PdfResumeStudio: React.FC<PdfResumeStudioProps> = ({
  profile,
  setProfile,
  atsAnalysis,
  currentUser,
  onSignIn
}) => {
  const [templateId, setTemplateId] = useState<ResumeTemplateId>('harvard');
  const [isEditing, setIsEditing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [savedCloudSuccess, setSavedCloudSuccess] = useState(false);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [cloudResumes, setCloudResumes] = useState<any[]>([]);
  const [showCloudDrawer, setShowCloudDrawer] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const documentRef = useRef<HTMLDivElement>(null);

  // Template metadata
  const templates: { id: ResumeTemplateId; name: string; tag: string; desc: string }[] = [
    { 
      id: 'harvard', 
      name: 'Harvard Classic', 
      tag: '100% ATS Safe', 
      desc: 'Traditional single-column serif, standard margins, preferred by Fortune 500 recruiters' 
    },
    { 
      id: 'modern', 
      name: 'Silicon Valley Modern', 
      tag: 'Modern Tech', 
      desc: 'Clean sans-serif with subtle indigo accents and modern structured sections' 
    },
    { 
      id: 'techsidebar', 
      name: 'Two-Column Engineering', 
      tag: 'Compact Density', 
      desc: 'Sidebar layout highlighting skills, tools, and education alongside rich work experience' 
    },
    { 
      id: 'executive', 
      name: 'Executive Minimalist', 
      tag: 'Corporate & Lead', 
      desc: 'Refined spacing, bold category dividers, and emphasis on quantifiable metrics' 
    }
  ];

  // Download high-resolution PDF (converting Tailwind v4 oklch/oklab/color-mix colors to RGB for html2canvas)
  const handleDownloadPdf = async () => {
    if (!documentRef.current) return;
    setIsExporting(true);
    setStatusNotice(null);

    try {
      if (isEditing) {
        setIsEditing(false);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      const element = documentRef.current;
      if (!element) return;

      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = 1;
      colorCanvas.height = 1;
      const colorCtx = colorCanvas.getContext('2d');
      const colorCache = new Map<string, string>();

      const resolveColorExpr = (expr: string): string => {
        const cached = colorCache.get(expr);
        if (cached !== undefined) return cached;
        if (!colorCtx) return 'transparent';
        colorCtx.fillStyle = 'rgba(0, 0, 0, 0)';
        colorCtx.fillStyle = expr;
        const resolved = colorCtx.fillStyle;
        const safe =
          resolved && !/(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(resolved)
            ? resolved
            : 'transparent';
        colorCache.set(expr, safe);
        return safe;
      };

      const replaceModernColors = (cssText: string): string => {
        if (!cssText || !/(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(cssText)) {
          return cssText;
        }
        const fnRegex = /(?:color-mix|oklch|oklab|lch|lab)\(/gi;
        let out = '';
        let lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = fnRegex.exec(cssText)) !== null) {
          const start = match.index;
          if (start < lastIndex) continue;
          let depth = 0;
          let i = start + match[0].length - 1;
          for (; i < cssText.length; i++) {
            if (cssText[i] === '(') depth++;
            else if (cssText[i] === ')') {
              depth--;
              if (depth === 0) {
                i++;
                break;
              }
            }
          }
          if (depth === 0) {
            out += cssText.slice(lastIndex, start);
            out += resolveColorExpr(cssText.slice(start, i));
            lastIndex = i;
            fnRegex.lastIndex = i;
          }
        }
        out += cssText.slice(lastIndex);
        return out;
      };

      const colorProps = [
        'color',
        'backgroundColor',
        'borderTopColor',
        'borderRightColor',
        'borderBottomColor',
        'borderLeftColor',
        'outlineColor',
        'textDecorationColor',
        'fill',
        'stroke',
      ] as const;

      // Pre-compute resolved RGB colors from the live DOM before cloning
      const liveNodes = [element, ...Array.from(element.querySelectorAll('*'))] as HTMLElement[];
      const resolvedSnapshots = liveNodes.map((node) => {
        const cs = window.getComputedStyle(node);
        const snap: Record<string, string> = {};
        for (const prop of colorProps) {
          const val = cs[prop];
          if (val && /(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(val)) {
            snap[prop] = replaceModernColors(val);
          } else if (val) {
            snap[prop] = val;
          }
        }
        if (cs.boxShadow && /(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(cs.boxShadow)) {
          snap.boxShadow = 'none';
        }
        if (cs.backgroundImage && /(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(cs.backgroundImage)) {
          snap.backgroundImage = 'none';
        }
        return snap;
      });

      // Render canvas at 2x resolution for razor-sharp text
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc, clonedEl) => {
          // 1. Scrub Tailwind v4 oklch/oklab/color-mix tokens in cloned <style> tags
          clonedDoc.querySelectorAll('style').forEach((styleTag) => {
            if (styleTag.textContent) {
              styleTag.textContent = replaceModernColors(styleTag.textContent);
            }
          });

          // 2. Scrub external same-origin <link rel="stylesheet"> stylesheets (production builds)
          Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]')).forEach((linkEl) => {
            try {
              const sheet = (linkEl as HTMLLinkElement).sheet;
              if (sheet && sheet.cssRules) {
                const rawCss = Array.from(sheet.cssRules)
                  .map((r) => r.cssText)
                  .join('\n');
                if (/(oklch|oklab|color-mix|\blch\(|\blab\()/i.test(rawCss)) {
                  const replacementStyle = clonedDoc.createElement('style');
                  replacementStyle.textContent = replaceModernColors(rawCss);
                  linkEl.parentNode?.replaceChild(replacementStyle, linkEl);
                }
              }
            } catch {
              // Ignore cross-origin font stylesheets (e.g. Google Fonts)
            }
          });

          // 3. Ensure root/body backgrounds don't carry oklch
          clonedDoc.documentElement.style.backgroundColor = '#ffffff';
          clonedDoc.documentElement.style.color = '#111827';
          clonedDoc.body.style.backgroundColor = '#ffffff';
          clonedDoc.body.style.color = '#111827';

          // 4. Apply pre-computed standard RGB inline colors onto every node in the cloned resume
          const clonedNodes = [clonedEl, ...Array.from(clonedEl.querySelectorAll('*'))] as HTMLElement[];
          clonedNodes.forEach((clonedNode, idx) => {
            const snap = resolvedSnapshots[idx];
            if (!snap) return;
            for (const [prop, val] of Object.entries(snap)) {
              (clonedNode.style as any)[prop] = val;
            }
          });
        },
      });

      const imgData = canvas.toDataURL('image/png');
      
      // Standard US Letter dimensions (8.5 x 11 inches) in mm: 215.9 x 279.4
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      const ratio = imgWidth / imgHeight;
      const renderHeight = pdfWidth / ratio;

      if (renderHeight <= pdfHeight) {
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, renderHeight);
      } else {
        // Multi-page handling if content is long
        let heightLeft = renderHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, renderHeight);
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
          position = heightLeft - renderHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, renderHeight);
          heightLeft -= pdfHeight;
        }
      }

      const cleanName = (profile.fullName || 'resume').toLowerCase().replace(/[^a-z0-9]/g, '_');
      pdf.save(`${cleanName}_resume.pdf`);
    } catch (err: any) {
      console.error('Error generating PDF:', err);
      setStatusNotice(err?.message || 'PDF export encountered an error. You can also use the Print button to save as PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  // Browser print fallback
  const handlePrint = () => {
    window.print();
  };

  // 1-Click apply ATS optimized bullets
  const handleApplyAtsBullets = () => {
    if (!atsAnalysis?.bulletFixes || atsAnalysis.bulletFixes.length === 0) {
      setStatusNotice('No ATS optimized bullets found yet. Run an ATS Score check first.');
      return;
    }

    const updatedExperience = [...profile.experience];
    let appliedCount = 0;

    // Replace the first bullets with improved ones or append them
    atsAnalysis.bulletFixes.forEach((fix, idx) => {
      if (updatedExperience[0]) {
        if (updatedExperience[0].bullets[idx]) {
          updatedExperience[0].bullets[idx] = fix.improved;
          appliedCount++;
        } else {
          updatedExperience[0].bullets.push(fix.improved);
          appliedCount++;
        }
      }
    });

    setProfile({
      ...profile,
      experience: updatedExperience
    });

    setStatusNotice(`Applied ${appliedCount} ATS metric bullet improvements into your resume.`);
    setTimeout(() => setStatusNotice(null), 4000);
  };

  // Cloud Save in Firestore
  const handleSaveToCloud = async () => {
    if (!currentUser) {
      onSignIn();
      return;
    }

    setIsSavingCloud(true);
    try {
      const resumeId = `resume_${Date.now()}`;
      await saveResumeToCloud(currentUser.uid, resumeId, {
        templateId,
        title: `${profile.fullName} - ${templateId}`,
        ...profile
      });
      setSavedCloudSuccess(true);
      setTimeout(() => setSavedCloudSuccess(false), 2500);
    } catch (err) {
      console.error('Error saving to cloud:', err);
    } finally {
      setIsSavingCloud(false);
    }
  };

  // Fetch Cloud Resumes
  const handleLoadCloudResumes = async () => {
    if (!currentUser) {
      onSignIn();
      return;
    }
    try {
      const resumes = await loadUserResumes(currentUser.uid);
      if (resumes) {
        setCloudResumes(resumes);
        setShowCloudDrawer(true);
      }
    } catch (err) {
      console.error('Error loading cloud resumes:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6">
      {statusNotice && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between gap-3">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-indigo-300 hover:text-white font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      {/* Top Banner & Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl mb-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Title & Info */}
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                PDF Resume Generator
              </span>
              <span className="text-xs text-slate-400">
                Real-Time In-Template Editor & Vector Export
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white mt-1">
              Select Template, Edit Directly & Export PDF
            </h1>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            {/* ATS Auto-Paste Helper */}
            {atsAnalysis?.bulletFixes && atsAnalysis.bulletFixes.length > 0 && (
              <button
                onClick={handleApplyAtsBullets}
                className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Automatically insert improved Google XYZ formula bullets"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Paste ATS Bullets</span>
              </button>
            )}

            {/* Edit Mode Toggle */}
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                isEditing
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
            >
              {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-indigo-400" />}
              <span>{isEditing ? 'Done Editing' : 'Edit Inside Template'}</span>
            </button>

            {/* Cloud Save (Firestore) */}
            <button
              onClick={handleSaveToCloud}
              disabled={isSavingCloud}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Save draft to Firebase Firestore"
            >
              <Cloud className="w-3.5 h-3.5 text-cyan-400" />
              <span>{savedCloudSuccess ? 'Saved to Cloud!' : isSavingCloud ? 'Saving...' : 'Save to Cloud'}</span>
            </button>

            {/* Print */}
            <button
              onClick={handlePrint}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer hidden sm:flex"
              title="Print directly or save via browser print dialog"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span>Print</span>
            </button>

            {/* Export PDF Button */}
            <button
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
            >
              {isExporting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Template Selector Pills */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-semibold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Resume Template:
          </span>
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => setTemplateId(tpl.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                templateId === tpl.id
                  ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400'
                  : 'bg-slate-950/70 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <span>{tpl.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                templateId === tpl.id ? 'bg-indigo-900/60 text-indigo-200' : 'bg-slate-800 text-slate-400'
              }`}>
                {tpl.tag}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Editing Mode Notice Banner */}
      {isEditing && (
        <div className="bg-amber-950/30 border border-amber-500/40 rounded-xl p-3 mb-6 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>In-Template Edit Mode Active:</strong> Click directly into any text, bullet point, or header in the sheet below to edit, add new bullets, or tweak formatting before downloading.
            </span>
          </div>
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold cursor-pointer"
          >
            Save & Finish
          </button>
        </div>
      )}

      {/* Printable Sheet Viewport Frame */}
      <div className="flex justify-center bg-slate-950/60 p-2 sm:p-8 rounded-3xl border border-slate-800/80 shadow-2xl overflow-x-auto">
        <div className="w-full max-w-[816px] transition-all">
          <ResumeTemplateDocument
            innerRef={documentRef}
            profile={profile}
            templateId={templateId}
            isEditing={isEditing}
            onUpdateProfile={(updated) => setProfile(updated)}
          />
        </div>
      </div>
    </div>
  );
};
