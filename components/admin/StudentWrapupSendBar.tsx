import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Mail, Send } from 'lucide-react';
import type { StudentWrapupBlastRunSummary } from '../../types';

interface Props {
  readyCount: number;
  missingStudentEmailCount: number;
  zeroStampCount: number;
  alreadySentCount: number;
  selectedStudentName: string;
  testEmail: string;
  onTestEmailChange: (value: string) => void;
  sending: boolean;
  sendingMode: 'test' | 'all' | null;
  sendError: string;
  sendSummary: StudentWrapupBlastRunSummary | null;
  onSendTest: () => void;
  onSendAll: () => void;
}

export const StudentWrapupSendBar: React.FC<Props> = ({
  readyCount,
  missingStudentEmailCount,
  zeroStampCount,
  alreadySentCount,
  selectedStudentName,
  testEmail,
  onTestEmailChange,
  sending,
  sendingMode,
  sendError,
  sendSummary,
  onSendTest,
  onSendAll,
}) => {
  const testReady = Boolean(testEmail.trim()) && Boolean(selectedStudentName) && !sending;

  return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/50 p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-800 text-white text-[11px] font-bold uppercase tracking-wider">
            <Send size={12} /> Send from the app
          </div>
          <h3 className="text-base font-extrabold text-gray-900">
            Microsoft 365 send via noreply-VP
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Send a test of the currently previewed student wrap-up to yourself first. School-wide send
            emails each eligible student at their school address from{' '}
            <strong>noreply-VP@sathyasai.nsw.edu.au</strong> with Secondary School Reply-To. Hidden,
            randomised, and drag-reordered comments are saved as drafts and used on send. Students
            with no school email, no stamps, or already sent for 2026 are skipped.
          </p>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-2 min-w-[16rem]">
          <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Test recipient
          </label>
          <input
            type="email"
            value={testEmail}
            onChange={(e) => onTestEmailChange(e.target.value)}
            placeholder="your.email@sathyasai.nsw.edu.au"
            className="text-xs font-mono bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-gray-800 w-full focus:outline-none focus:ring-2 focus:ring-emerald-600"
            disabled={sending}
          />
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              type="button"
              disabled={!testReady}
              onClick={onSendTest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-700 bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-bold disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              {sending && sendingMode === 'test' ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Sending test...
                </>
              ) : (
                <>
                  <Mail size={14} /> Send test of {selectedStudentName.split(' ')[0] || 'student'}
                </>
              )}
            </button>
            <button
              type="button"
              disabled={sending || readyCount === 0}
              onClick={onSendAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              {sending && sendingMode === 'all' ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Sending to students...
                </>
              ) : (
                <>
                  <Send size={14} /> Send all student wrap-ups ({readyCount})
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="px-2.5 py-1 rounded-lg bg-emerald-100/80 border border-emerald-200 font-semibold text-emerald-950">
          Ready to send: <strong>{readyCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-950">
          No school email: <strong>{missingStudentEmailCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 font-semibold text-gray-700">
          0 stamps (skipped): <strong>{zeroStampCount}</strong>
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 font-semibold text-gray-700">
          Already sent 2026: <strong>{alreadySentCount}</strong>
        </span>
      </div>

      {sendSummary && (
        <div className="p-3 rounded-lg bg-emerald-100/90 border border-emerald-300 text-emerald-950 text-xs flex items-start gap-2">
          <CheckCircle2 size={16} className="text-emerald-800 shrink-0 mt-0.5" />
          <div>
            <strong>Send complete.</strong> Sent <strong>{sendSummary.sent}</strong>
            {sendSummary.skippedNoStudentEmail > 0
              ? ` · ${sendSummary.skippedNoStudentEmail} no school email`
              : ''}
            {sendSummary.skippedNoStamps > 0 ? ` · ${sendSummary.skippedNoStamps} no stamps` : ''}
            {sendSummary.skippedAlreadySent > 0
              ? ` · ${sendSummary.skippedAlreadySent} already sent`
              : ''}
            {sendSummary.skippedArchived > 0
              ? ` · ${sendSummary.skippedArchived} archived/staff`
              : ''}
            {sendSummary.failed > 0 ? ` · ${sendSummary.failed} failed` : ''}.
          </div>
        </div>
      )}

      {sendError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{sendError}</span>
        </div>
      )}
    </div>
  );
};
