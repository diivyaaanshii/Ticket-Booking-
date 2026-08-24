import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  Eye,
  Code,
  Smartphone,
  Monitor,
  Save,
  RotateCcw,
  Send,
  Sparkles,
  Check,
  Copy,
  Info,
  Layers,
  AlertCircle,
  HelpCircle,
  Tag,
  Palette,
  ExternalLink,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { EmailTemplate, EmailTemplateVariable, EventListing, User } from '../types.js';
import { api } from '../lib/api.js';

interface EmailTemplateStudioProps {
  currentUser?: User;
  events?: EventListing[];
  onNotificationSent?: () => void;
}

export const EmailTemplateStudio: React.FC<EmailTemplateStudioProps> = ({
  currentUser,
  events = [],
  onNotificationSent
}) => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [activeTemplateId, setActiveTemplateId] = useState<string>('booking_confirmation');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [sendingTest, setSendingTest] = useState<boolean>(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [testSentMessage, setTestSentMessage] = useState<string | null>(null);
  const [copiedHtml, setCopiedHtml] = useState<boolean>(false);

  // Editor states
  const [subjectInput, setSubjectInput] = useState<string>('');
  const [bodyHtmlInput, setBodyHtmlInput] = useState<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Preview Mode
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewTab, setPreviewTab] = useState<'visual' | 'code' | 'variables'>('visual');
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Custom Sample Variables for Preview
  const [sampleVariables, setSampleVariables] = useState<Record<string, string>>({});
  const [showSampleDataEditor, setShowSampleDataEditor] = useState<boolean>(false);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Fetch all templates from API
  const fetchTemplates = async (selectId?: string) => {
    setLoading(true);
    try {
      const res = await api.getEmailTemplates();
      if (res.success && res.templates) {
        setTemplates(res.templates);
        const targetId = selectId || activeTemplateId;
        const active = res.templates.find(t => t.id === targetId) || res.templates[0];
        if (active) {
          setActiveTemplateId(active.id);
          setSubjectInput(active.subject);
          setBodyHtmlInput(active.bodyHtml);
          initSampleVariables(active);
        }
      }
    } catch (err) {
      console.error('Failed to fetch email templates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const activeTemplate = templates.find(t => t.id === activeTemplateId) || templates[0];

  // Initialize sample variable values from template metadata or selected event
  const initSampleVariables = (template: EmailTemplate, event?: EventListing) => {
    const vars: Record<string, string> = {};
    if (template && template.variables) {
      template.variables.forEach(v => {
        vars[v.key] = v.sampleValue;
      });
    }

    // Override with current user or selected event if available
    if (currentUser) {
      if (vars['customerName']) vars['customerName'] = currentUser.name;
      if (vars['customerEmail']) vars['customerEmail'] = currentUser.email;
    }

    if (event) {
      if (vars['eventTitle']) vars['eventTitle'] = event.title;
      if (vars['eventType']) vars['eventType'] = event.type.toUpperCase();
      if (vars['venueName']) vars['venueName'] = event.venueName;
      if (vars['eventDate']) vars['eventDate'] = event.date;
      if (vars['eventTime']) vars['eventTime'] = event.time;
    }

    setSampleVariables(vars);
  };

  // Switch active template tab
  const handleSelectTemplate = (tpl: EmailTemplate) => {
    if (hasUnsavedChanges) {
      const confirmDiscard = window.confirm('You have unsaved changes in this template. Discard changes?');
      if (!confirmDiscard) return;
    }
    setActiveTemplateId(tpl.id);
    setSubjectInput(tpl.subject);
    setBodyHtmlInput(tpl.bodyHtml);
    setHasUnsavedChanges(false);
    initSampleVariables(tpl);
  };

  // Synchronize when active template changes
  const handleSubjectChange = (val: string) => {
    setSubjectInput(val);
    setHasUnsavedChanges(true);
  };

  const handleBodyHtmlChange = (val: string) => {
    setBodyHtmlInput(val);
    setHasUnsavedChanges(true);
  };

  // Variable chip insertion into editor
  const handleInsertVariable = (variableKey: string) => {
    const token = `{{${variableKey}}}`;
    const textarea = textareaRef.current;
    if (!textarea) {
      setBodyHtmlInput(prev => prev + token);
      setHasUnsavedChanges(true);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = bodyHtmlInput;
    const updated = current.substring(0, start) + token + current.substring(end);
    setBodyHtmlInput(updated);
    setHasUnsavedChanges(true);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  };

  // Save template to server
  const handleSaveTemplate = async () => {
    if (!activeTemplate) return;
    setSaving(true);
    setSaveSuccessMessage(null);
    try {
      const res = await api.updateEmailTemplate(activeTemplate.id, {
        subject: subjectInput,
        bodyHtml: bodyHtmlInput
      });
      if (res.success) {
        setHasUnsavedChanges(false);
        setSaveSuccessMessage(`Template "${activeTemplate.name}" successfully updated & live!`);
        setTimeout(() => setSaveSuccessMessage(null), 4000);
        // Refresh local cache
        fetchTemplates(activeTemplate.id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  // Reset template to default
  const handleResetToDefault = async () => {
    if (!activeTemplate) return;
    const confirmReset = window.confirm(
      `Are you sure you want to reset "${activeTemplate.name}" to its original default layout? Any custom changes will be overwritten.`
    );
    if (!confirmReset) return;

    try {
      const res = await api.resetEmailTemplate(activeTemplate.id);
      if (res.success && res.template) {
        setSubjectInput(res.template.subject);
        setBodyHtmlInput(res.template.bodyHtml);
        setHasUnsavedChanges(false);
        setSaveSuccessMessage(`Template restored to factory default layout.`);
        setTimeout(() => setSaveSuccessMessage(null), 4000);
        fetchTemplates(activeTemplate.id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to reset template');
    }
  };

  // Send live sample email to current user's inbox
  const handleSendTestEmail = async () => {
    if (!activeTemplate) return;
    setSendingTest(true);
    setTestSentMessage(null);

    const recipient = currentUser?.email || 'divyanshi@showtime.vip';
    try {
      const res = await api.sendTestEmail({
        templateId: activeTemplate.id,
        subject: subjectInput,
        bodyHtml: bodyHtmlInput,
        variables: sampleVariables,
        recipientEmail: recipient
      });

      if (res.success) {
        setTestSentMessage(`Live preview email sent to ${recipient}! Check the notification bell at the top right.`);
        if (onNotificationSent) onNotificationSent();
        setTimeout(() => setTestSentMessage(null), 5000);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to send test email');
    } finally {
      setSendingTest(false);
    }
  };

  // Compute interpolated string for live preview
  const interpolateString = (templateStr: string, vars: Record<string, string>): string => {
    let result = templateStr;
    for (const [k, v] of Object.entries(vars)) {
      const regex = new RegExp(`{{\\s*${k}\\s*}}`, 'g');
      result = result.replace(regex, v !== undefined ? v : '');
    }
    return result;
  };

  const renderedSubject = interpolateString(subjectInput, sampleVariables);
  const renderedHtml = interpolateString(bodyHtmlInput, sampleVariables);

  // Copy rendered HTML
  const handleCopyHtml = () => {
    navigator.clipboard.writeText(renderedHtml);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2500);
  };

  // Apply quick theme presets
  const applyPreset = (presetType: 'gold' | 'neon' | 'platinum' | 'clean') => {
    if (!activeTemplate) return;
    if (activeTemplate.id === 'booking_confirmation') {
      if (presetType === 'gold') {
        setBodyHtmlInput(prev =>
          prev
            .replace(/#10b981/g, '#c5a059')
            .replace(/#4338ca/g, '#c5a059')
            .replace(/#059669/g, '#c5a059')
        );
      } else if (presetType === 'neon') {
        setBodyHtmlInput(prev =>
          prev
            .replace(/#0f172a/g, '#18022b')
            .replace(/#1e1b4b/g, '#3b0764')
            .replace(/#c5a059/g, '#c084fc')
        );
      }
      setHasUnsavedChanges(true);
    }
  };

  if (loading && templates.length === 0) {
    return (
      <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-12 text-center text-zinc-400">
        <RefreshCw className="w-8 h-8 animate-spin text-[#C5A059] mx-auto mb-3" />
        <p className="text-sm font-semibold">Loading Email Template Studio...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in" id="email-template-studio-root">
      {/* Studio Header */}
      <div className="bg-[#0F0F11] rounded-2xl border border-white/10 p-6 sm:p-8 text-[#D1D1D1] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C5A059]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 rounded-lg bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30">
                <Mail className="w-4 h-4" />
              </span>
              <span className="text-xs uppercase font-bold tracking-widest text-[#C5A059]">
                Transactional Email Studio
              </span>
              {hasUnsavedChanges && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <AlertCircle className="w-3 h-3" />
                  Unsaved Changes
                </span>
              )}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-light italic text-white tracking-tight">
              HTML Email Template Customizer & Live Preview Sandbox
            </h2>
            <p className="text-xs text-zinc-400 mt-1 max-w-3xl leading-relaxed">
              Design, customize, and test high-converting HTML email notifications sent to attendees, including booking confirmation digital passes, QR turnstile codes, priority waitlist drops, and instant refund receipts.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              id="reset-template-btn"
              onClick={handleResetToDefault}
              className="px-3.5 py-2 rounded-lg bg-[#141416] hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
              title="Reset to default template structure"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
              Reset Default
            </button>

            <button
              id="send-test-email-btn"
              onClick={handleSendTestEmail}
              disabled={sendingTest}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {sendingTest ? 'Sending Test...' : 'Send Test Notification'}
            </button>

            <button
              id="save-template-btn"
              onClick={handleSaveTemplate}
              disabled={saving || !hasUnsavedChanges}
              className={`px-5 py-2 rounded-lg font-bold text-xs flex items-center gap-2 transition-all shadow-lg active:scale-95 ${
                hasUnsavedChanges
                  ? 'bg-[#C5A059] hover:bg-[#D4B36D] text-[#0A0A0B] cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/5'
              }`}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save & Publish Template'}
            </button>
          </div>
        </div>

        {/* Notifications & Alert Banners */}
        {saveSuccessMessage && (
          <div className="mt-4 p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{saveSuccessMessage}</span>
          </div>
        )}

        {testSentMessage && (
          <div className="mt-4 p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-indigo-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-indigo-400" />
              <span>{testSentMessage}</span>
            </div>
            <span className="text-[10px] text-indigo-300 uppercase font-mono tracking-wider">
              Delivered to in-app drawer
            </span>
          </div>
        )}

        {/* Template Selector Navigation */}
        <div className="flex items-center gap-2 pt-6 overflow-x-auto pb-1">
          {templates.map(tpl => {
            const isSelected = tpl.id === activeTemplateId;
            let iconBadge = '🎟️';
            if (tpl.id === 'waitlist_offer') iconBadge = '⚡';
            if (tpl.id === 'cancellation_confirmed') iconBadge = '↩️';
            if (tpl.id === 'hold_expired') iconBadge = '⏰';

            return (
              <button
                key={tpl.id}
                id={`template-tab-${tpl.id}`}
                onClick={() => handleSelectTemplate(tpl)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#C5A059] text-[#0A0A0B] shadow-md'
                    : 'bg-[#0A0A0B] text-zinc-400 hover:text-white border border-white/10 hover:border-white/20'
                }`}
              >
                <span>{iconBadge}</span>
                <span>{tpl.name}</span>
                {tpl.lastUpdated && isSelected && (
                  <span className="text-[10px] opacity-75 font-normal ml-1">
                    (Updated {new Date(tpl.lastUpdated).toLocaleDateString()})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Grid: Editor (Left) & Multi-Viewport Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: CUSTOMIZATION & CODE EDITOR (5 or 6 cols)   */}
        {/* ========================================================= */}
        <div className="lg:col-span-6 space-y-4">
          {/* Template Info Card */}
          <div className="bg-[#0F0F11] rounded-xl border border-white/10 p-4 text-[#D1D1D1] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C5A059]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  {activeTemplate?.name}
                </span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#0A0A0B] text-zinc-400 border border-white/10 font-mono">
                Type: {activeTemplate?.type}
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {activeTemplate?.description}
            </p>

            {/* Subject Line Field */}
            <div className="pt-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5 flex items-center justify-between">
                <span>Email Subject Line Template</span>
                <span className="text-[10px] font-normal text-zinc-500 font-mono">
                  Interpolates: {subjectInput.length} chars
                </span>
              </label>
              <input
                id="template-subject-input"
                type="text"
                value={subjectInput}
                onChange={e => handleSubjectChange(e.target.value)}
                placeholder="e.g. 🎟️ Confirmed: {{eventTitle}} (Ref: {{bookingRef}})"
                className="w-full bg-[#0A0A0B] border border-white/10 focus:border-[#C5A059] rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none transition-colors font-medium"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Resolved Live: <span className="text-zinc-300 font-medium italic">"{renderedSubject}"</span>
              </p>
            </div>
          </div>

          {/* Dynamic Placeholders & Variable Injector */}
          <div className="bg-[#0F0F11] rounded-xl border border-white/10 p-4 text-[#D1D1D1] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C5A059]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Click-to-Insert Dynamic Variables
                </span>
              </div>
              <span className="text-[10px] text-zinc-500">
                Click chip to inject into editor
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {activeTemplate?.variables?.map(v => (
                <button
                  key={v.key}
                  onClick={() => handleInsertVariable(v.key)}
                  title={`${v.description} (Sample: ${v.sampleValue})`}
                  className="px-2.5 py-1 rounded-md bg-[#0A0A0B] hover:bg-[#C5A059]/20 text-zinc-300 hover:text-[#C5A059] border border-white/10 hover:border-[#C5A059]/40 text-[11px] font-mono transition-all flex items-center gap-1 active:scale-95 group"
                >
                  <span className="text-[#C5A059] font-bold">+</span>
                  <span>{`{{${v.key}}}`}</span>
                  <span className="text-[9px] text-zinc-500 group-hover:text-zinc-400 ml-0.5">
                    ({v.label})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* HTML Source Code Editor */}
          <div className="bg-[#0F0F11] rounded-xl border border-white/10 p-4 text-[#D1D1D1] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-[#C5A059]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  HTML Body Editor
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
                <span>{bodyHtmlInput.split('\n').length} lines</span>
                <span>•</span>
                <span>{(new Blob([bodyHtmlInput]).size / 1024).toFixed(1)} KB</span>
              </div>
            </div>

            {/* Quick Themes Toolbar */}
            {activeTemplate?.id === 'booking_confirmation' && (
              <div className="flex items-center gap-2 text-[11px] text-zinc-400 bg-[#0A0A0B] p-2 rounded-lg border border-white/5">
                <Palette className="w-3.5 h-3.5 text-[#C5A059]" />
                <span className="font-semibold text-zinc-300">Quick Themes:</span>
                <button
                  onClick={() => applyPreset('gold')}
                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-amber-300 text-[10px] font-medium border border-amber-500/20"
                >
                  Obsidian Gold
                </button>
                <button
                  onClick={() => applyPreset('neon')}
                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-purple-300 text-[10px] font-medium border border-purple-500/20"
                >
                  Midnight Purple
                </button>
              </div>
            )}

            <div className="relative">
              <textarea
                ref={textareaRef}
                id="template-body-textarea"
                rows={18}
                value={bodyHtmlInput}
                onChange={e => handleBodyHtmlChange(e.target.value)}
                placeholder="Write standard inline-styled HTML for your transactional emails..."
                className="w-full bg-[#0A0A0B] border border-white/10 focus:border-[#C5A059] rounded-lg p-3.5 text-[11px] font-mono text-zinc-200 leading-relaxed focus:outline-none transition-colors resize-y selection:bg-[#C5A059]/30"
                spellCheck={false}
              />
            </div>

            {/* Sample Variables Live Configurator Drawer */}
            <div className="border-t border-white/10 pt-3">
              <button
                onClick={() => setShowSampleDataEditor(!showSampleDataEditor)}
                className="text-xs text-[#C5A059] hover:underline font-semibold flex items-center gap-1.5"
              >
                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showSampleDataEditor ? 'rotate-90' : ''}`} />
                {showSampleDataEditor ? 'Hide Sample Test Data Editor' : 'Customize Preview Sample Values & Event'}
              </button>

              {showSampleDataEditor && (
                <div className="mt-3 p-3.5 bg-[#0A0A0B] rounded-lg border border-white/10 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-[11px] font-bold text-zinc-300 uppercase">
                      Select Real Event for Sample Data:
                    </span>
                    {events.length > 0 && (
                      <select
                        value={selectedEventId}
                        onChange={e => {
                          setSelectedEventId(e.target.value);
                          const chosen = events.find(ev => ev.id === e.target.value);
                          if (chosen && activeTemplate) {
                            initSampleVariables(activeTemplate, chosen);
                          }
                        }}
                        className="bg-[#141416] border border-white/10 rounded px-2 py-1 text-[11px] text-white focus:outline-none"
                      >
                        <option value="">-- Choose Loaded Event --</option>
                        {events.map(ev => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title} ({ev.city || ev.venueName})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {Object.entries(sampleVariables).map(([key, val]) => (
                      <div key={key}>
                        <label className="block text-[10px] font-mono text-zinc-400 mb-0.5 truncate">
                          {key}
                        </label>
                        <input
                          type="text"
                          value={val}
                          onChange={e =>
                            setSampleVariables(prev => ({
                              ...prev,
                              [key]: e.target.value
                            }))
                          }
                          className="w-full bg-[#141416] border border-white/10 focus:border-[#C5A059] rounded px-2 py-1 text-[11px] text-white font-mono"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: INTERACTIVE MULTI-VIEWPORT PREVIEW CANVAS   */}
        {/* ========================================================= */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#0F0F11] rounded-xl border border-white/10 p-4 text-[#D1D1D1] space-y-4 shadow-xl">
            {/* Viewport & View Mode Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
              {/* Tab Mode: Visual / Source / Variables */}
              <div className="flex items-center gap-1 bg-[#0A0A0B] p-1 rounded-lg border border-white/10">
                <button
                  id="preview-mode-visual"
                  onClick={() => setPreviewTab('visual')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    previewTab === 'visual'
                      ? 'bg-[#C5A059] text-[#0A0A0B] shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Live Preview
                </button>
                <button
                  id="preview-mode-code"
                  onClick={() => setPreviewTab('code')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    previewTab === 'code'
                      ? 'bg-[#C5A059] text-[#0A0A0B] shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Code className="w-3.5 h-3.5" />
                  Compiled HTML
                </button>
                <button
                  id="preview-mode-variables"
                  onClick={() => setPreviewTab('variables')}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                    previewTab === 'variables'
                      ? 'bg-[#C5A059] text-[#0A0A0B] shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  Variables Table
                </button>
              </div>

              {/* Viewport Device Switcher */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[#0A0A0B] p-1 rounded-lg border border-white/10">
                  <button
                    id="viewport-desktop-btn"
                    onClick={() => setViewportMode('desktop')}
                    className={`p-1.5 rounded-md transition-colors ${
                      viewportMode === 'desktop'
                        ? 'bg-white/20 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                    title="Desktop Email Client (640px max)"
                  >
                    <Monitor className="w-4 h-4" />
                  </button>
                  <button
                    id="viewport-mobile-btn"
                    onClick={() => setViewportMode('mobile')}
                    className={`p-1.5 rounded-md transition-colors ${
                      viewportMode === 'mobile'
                        ? 'bg-white/20 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                    title="Smartphone View (375px)"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>
                </div>

                {/* Copy HTML Button */}
                <button
                  onClick={handleCopyHtml}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0A0A0B] hover:bg-white/10 text-zinc-300 text-xs font-medium border border-white/10 flex items-center gap-1 transition-colors"
                  title="Copy resolved HTML markup"
                >
                  {copiedHtml ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
                  <span>{copiedHtml ? 'Copied!' : 'Copy HTML'}</span>
                </button>
              </div>
            </div>

            {/* Email Client Header Preview Simulation */}
            <div className="bg-[#141416] rounded-xl border border-white/10 p-3.5 text-xs space-y-2 shadow-inner">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-400 font-semibold text-[11px]">From:</span>
                    <span className="text-white font-medium text-xs">
                      ShowTime Concierge &lt;<span className="text-[#C5A059]">concierge@showtime.vip</span>&gt;
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-mono border border-emerald-500/30">
                      ✓ DKIM Verified
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-400 font-semibold text-[11px]">To:</span>
                    <span className="text-zinc-200">
                      {sampleVariables['customerName'] || 'Divyanshi Sharma'} &lt;
                      <span className="text-zinc-400 font-mono">{sampleVariables['customerEmail'] || 'divyanshi@showtime.vip'}</span>&gt;
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-zinc-400 font-semibold text-[11px]">Subject:</span>
                    <span className="text-white font-bold text-xs">
                      {renderedSubject || '(No Subject)'}
                    </span>
                  </div>
                </div>

                <div className="text-right text-[10px] text-zinc-500 shrink-0">
                  <span>Priority: High</span>
                  <div className="text-zinc-400">Just now</div>
                </div>
              </div>
            </div>

            {/* 1. VISUAL PREVIEW CANVAS */}
            {previewTab === 'visual' && (
              <div className="bg-[#050506] rounded-xl border border-white/10 p-4 sm:p-6 flex justify-center items-center min-h-[540px] overflow-x-auto relative">
                {viewportMode === 'desktop' ? (
                  // Desktop Frame
                  <div
                    className="w-full max-w-[620px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-300 transition-all"
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                  >
                    <iframe
                      title="Desktop Email HTML Preview"
                      srcDoc={renderedHtml}
                      className="w-full h-[620px] border-0"
                      sandbox="allow-same-origin"
                    />
                  </div>
                ) : (
                  // Mobile Smartphone Frame
                  <div className="w-[375px] bg-[#1a1a1e] p-3.5 rounded-[44px] shadow-2xl border-[4px] border-zinc-700 relative">
                    {/* Speaker notch / island */}
                    <div className="w-28 h-4 bg-black rounded-full mx-auto mb-2 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-zinc-800 mr-2" />
                      <div className="w-8 h-1.5 rounded-full bg-zinc-900" />
                    </div>

                    {/* Smartphone Screen container */}
                    <div className="bg-white rounded-[28px] overflow-hidden shadow-inner h-[560px]">
                      <iframe
                        title="Mobile Email HTML Preview"
                        srcDoc={renderedHtml}
                        className="w-full h-full border-0"
                        sandbox="allow-same-origin"
                      />
                    </div>

                    {/* Bottom Home Indicator */}
                    <div className="w-32 h-1 bg-zinc-600 rounded-full mx-auto mt-3" />
                  </div>
                )}
              </div>
            )}

            {/* 2. COMPILED HTML CODE PREVIEW */}
            {previewTab === 'code' && (
              <div className="bg-[#050506] rounded-xl border border-white/10 p-4 min-h-[500px] overflow-hidden">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs">
                  <span className="text-zinc-400 font-mono text-[11px]">
                    Rendered Output HTML ({renderedHtml.length} characters)
                  </span>
                  <button
                    onClick={handleCopyHtml}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[10px] font-semibold flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedHtml ? 'Copied to Clipboard' : 'Copy All'}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-zinc-300 leading-relaxed overflow-x-auto max-h-[520px] p-2 bg-[#0A0A0B] rounded-lg">
                  <code>{renderedHtml}</code>
                </pre>
              </div>
            )}

            {/* 3. VARIABLES TABLE AUDIT */}
            {previewTab === 'variables' && (
              <div className="bg-[#050506] rounded-xl border border-white/10 p-4 min-h-[500px] space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#C5A059]" />
                  <span>Dynamic Variable Mapping Audit</span>
                </div>
                <p className="text-xs text-zinc-400">
                  Every template placeholder tag is evaluated against real booking metadata before dispatch:
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-mono">
                    <thead>
                      <tr className="border-b border-white/10 text-zinc-400 text-[11px]">
                        <th className="py-2 px-3">Placeholder Key</th>
                        <th className="py-2 px-3">Resolved Sample Value</th>
                        <th className="py-2 px-3">Field Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {activeTemplate?.variables?.map(v => (
                        <tr key={v.key} className="hover:bg-white/5 transition-colors">
                          <td className="py-2.5 px-3 text-[#C5A059] font-bold">
                            {`{{${v.key}}}`}
                          </td>
                          <td className="py-2.5 px-3 text-white max-w-[200px] truncate">
                            {sampleVariables[v.key] || v.sampleValue}
                          </td>
                          <td className="py-2.5 px-3 text-zinc-400 text-[11px] font-sans">
                            {v.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
