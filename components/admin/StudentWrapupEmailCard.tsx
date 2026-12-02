import React, { useMemo, useRef, useState } from 'react';
import { Reorder } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MessageSquare,
  Reply,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { Signature } from '../../types';
import {
  MAX_COMMENTS_PER_TEACHER,
  MAX_PEER_NOMINATED_COMMENTS,
  MAX_SELF_NOMINATED_COMMENTS,
} from '../../utils/familyRecapEmail';
import {
  getRecapTierLabel,
  MAX_STUDENT_WRAPUP_COMMENTS,
  type StudentWrapupSummary,
} from '../../utils/studentWrapupEmail';
import { SortableFamilyRecapCommentItem } from './FamilyRecapCommentItem';

interface Props {
  summary: StudentWrapupSummary;
  excludedCount: number;
  hasDraft?: boolean;
  draftSaveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  draftSaveError?: string;
  sendingTest?: boolean;
  onSendTest?: () => void;
  onSaveNote: (sig: Signature, newNote: string) => Promise<boolean>;
  onExcludeComment: (sigId: string) => void;
  onResetExcluded: () => void;
  onRandomiseComments: () => void;
  onReorderComments: (orderedIds: string[]) => void;
}

export const StudentWrapupEmailCard: React.FC<Props> = ({
  summary,
  excludedCount,
  hasDraft,
  draftSaveStatus = 'idle',
  draftSaveError,
  sendingTest,
  onSendTest,
  onSaveNote,
  onExcludeComment,
  onResetExcluded,
  onRandomiseComments,
  onReorderComments,
}) => {
  const [viewMode, setViewMode] = useState<'STYLED' | 'PLAIN'>('STYLED');
  const [copiedKind, setCopiedKind] = useState<'STYLED' | 'PLAIN' | null>(null);

  const {
    student,
    firstName,
    studentEmail,
    senderEmail,
    replyToEmail,
    passportLink,
    tier,
    comments,
    allCommentsNewestFirst,
    subjectLine,
    plainText,
    inlineHtml,
  } = summary;

  const commentIds = comments.map((c) => c.id);
  const [dragOrder, setDragOrder] = useState(commentIds);
  const [isDragging, setIsDragging] = useState(false);
  const displayIds = isDragging ? dragOrder : commentIds;
  const dragOrderRef = useRef(displayIds);
  dragOrderRef.current = displayIds;

  const commentsById = useMemo(() => new Map(comments.map((c) => [c.id, c])), [comments]);
  const orderedComments = displayIds
    .map((id) => commentsById.get(id))
    .filter((sig): sig is Signature => Boolean(sig));
  const visibleComments = orderedComments.length > 0 ? orderedComments : comments;

  const handleDragStart = () => setIsDragging(true);
  const handleDragEnd = () => {
    const next = dragOrderRef.current;
    setIsDragging(false);
    if (next.join('|') === commentIds.join('|')) return;
    onReorderComments(next);
  };

  const handleCopyStyled = async () => {
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([inlineHtml], { type: 'text/html' }),
            'text/plain': new Blob([plainText], { type: 'text/plain' }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(plainText);
      }
      setCopiedKind('STYLED');
      setTimeout(() => setCopiedKind(null), 2200);
    } catch {
      await navigator.clipboard.writeText(plainText);
      setCopiedKind('STYLED');
      setTimeout(() => setCopiedKind(null), 2200);
    }
  };

  const handleCopyPlain = async () => {
    await navigator.clipboard.writeText(plainText);
    setCopiedKind('PLAIN');
    setTimeout(() => setCopiedKind(null), 2200);
  };

  const mailtoHref = `mailto:${encodeURIComponent(studentEmail)}?subject=${encodeURIComponent(subjectLine)}`;

  const tierBadgeClass =
    tier === 'HIGH'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
      : tier === 'MODERATE'
        ? 'bg-blue-100 text-blue-900 border-blue-200'
        : tier === 'LIGHT'
          ? 'bg-amber-100 text-amber-900 border-amber-200'
          : 'bg-gray-100 text-gray-600 border-gray-200';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200">
          <button
            type="button"
            onClick={() => setViewMode('STYLED')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors ${
              viewMode === 'STYLED' ? 'bg-emerald-800 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Sparkles size={14} /> Styled App Email
          </button>
          <button
            type="button"
            onClick={() => setViewMode('PLAIN')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors ${
              viewMode === 'PLAIN' ? 'bg-emerald-800 text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText size={14} /> Plain Text
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyStyled}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 shadow-sm"
          >
            {copiedKind === 'STYLED' ? <Check size={14} /> : <Copy size={14} />}
            {copiedKind === 'STYLED' ? 'Copied Styled Email!' : 'Copy Styled Email'}
          </button>
          <button
            type="button"
            onClick={handleCopyPlain}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 flex items-center gap-1.5"
          >
            {copiedKind === 'PLAIN' ? <Check size={14} /> : <FileText size={14} />}
            {copiedKind === 'PLAIN' ? 'Copied Text!' : 'Copy Plain Text'}
          </button>
          {onSendTest && (
            <button
              type="button"
              onClick={onSendTest}
              disabled={sendingTest}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send size={14} />
              {sendingTest ? 'Sending test...' : 'Send test of this student'}
            </button>
          )}
          {studentEmail && (
            <a
              href={mailtoHref}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1.5"
              title={`Open mail client to ${studentEmail}`}
            >
              <ExternalLink size={14} /> Open Mail Client
            </a>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 pb-2 border-b border-gray-100">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <strong className="text-gray-500">From:</strong>{' '}
              <code className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded font-mono">{senderEmail}</code>
            </span>
            <span className="flex items-center gap-1">
              <Reply size={13} className="text-emerald-700" />
              <strong className="text-gray-500">Reply-To (Secondary):</strong>{' '}
              <code className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded font-mono font-semibold">
                {replyToEmail}
              </code>
            </span>
          </div>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${tierBadgeClass}`}>
            {getRecapTierLabel(tier)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-gray-700 pt-0.5">
          <Mail size={16} className="text-emerald-700 shrink-0" />
          <span className="font-semibold text-gray-500">To:</span>
          <span className="font-bold text-gray-900">{student.name}</span>
          {studentEmail ? (
            <span className="text-xs bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-mono border border-emerald-200">
              {studentEmail}
            </span>
          ) : (
            <span className="text-xs bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full font-medium border border-amber-200">
              No school email on file
            </span>
          )}
        </div>

        <div className="flex items-start gap-2 pt-1 border-t border-gray-100">
          <span className="font-semibold text-gray-500 shrink-0">Subject:</span>
          <span className="font-bold text-gray-900">{subjectLine}</span>
        </div>
        <p className="text-[11px] text-gray-500">
          Login button opens <code className="font-mono">{passportLink}</code>
        </p>
      </div>

      {viewMode === 'PLAIN' ? (
        <pre className="bg-gray-900 text-gray-100 p-6 rounded-2xl text-xs sm:text-sm font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto border border-gray-800 shadow-inner">
          {plainText}
        </pre>
      ) : (
        <div
          className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden"
          dangerouslySetInnerHTML={{ __html: inlineHtml }}
        />
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-base font-bold text-blue-900 flex items-center gap-2">
              <MessageSquare size={18} className="text-emerald-600" />
              Shout-outs in this email ({comments.length}
              {allCommentsNewestFirst.length > comments.length ? ` of ${allCommentsNewestFirst.length}` : ''})
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">
              Max {MAX_STUDENT_WRAPUP_COMMENTS} comments &bull; Max {MAX_COMMENTS_PER_TEACHER} per teacher
              &bull; Max {MAX_SELF_NOMINATED_COMMENTS} self-nominated &amp; {MAX_PEER_NOMINATED_COMMENTS}{' '}
              peer-nominated &bull; Drag to reorder &bull; Drafts auto-save
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {draftSaveStatus === 'saving' && (
              <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1">
                <Loader2 size={12} className="animate-spin" /> Saving draft…
              </span>
            )}
            {draftSaveStatus === 'saved' && hasDraft && (
              <span className="text-[11px] font-semibold text-emerald-700">Draft saved</span>
            )}
            {draftSaveStatus === 'error' && (
              <span className="text-[11px] font-semibold text-red-700 max-w-xs">
                Could not save draft{draftSaveError ? `: ${draftSaveError}` : ''}
              </span>
            )}
            {comments.length > 1 && (
              <button
                type="button"
                onClick={onRandomiseComments}
                className="text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              >
                <Shuffle size={12} /> Randomise order
              </button>
            )}
            {hasDraft && (
              <button
                type="button"
                onClick={onResetExcluded}
                className="text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              >
                <RotateCcw size={12} />{' '}
                {excludedCount > 0 ? `Reset to auto (${excludedCount} hidden)` : 'Reset to auto selection'}
              </button>
            )}
          </div>
        </div>

        {comments.length === 0 ? (
          <div className="p-6 text-center bg-gray-50 rounded-xl border border-gray-100 text-sm text-gray-500">
            No written teacher comments recorded on {firstName}’s stamps yet.
          </div>
        ) : (
          <Reorder.Group
            axis="y"
            values={visibleComments.map((c) => c.id)}
            onReorder={(ids) => {
              setIsDragging(true);
              setDragOrder(ids);
            }}
            className="space-y-3"
          >
            {visibleComments.map((sig) => (
              <SortableFamilyRecapCommentItem
                key={sig.id}
                sig={sig}
                onSaveNote={onSaveNote}
                onExcludeFromEmail={onExcludeComment}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />
            ))}
          </Reorder.Group>
        )}
      </div>
    </div>
  );
};
