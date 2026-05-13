'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import type { KudosCreateInput } from '@/lib/kudos/validation';
import { AnonymousToggle } from './anonymous-toggle';
import { AwardTitleField } from './award-title-field';
import { HashtagField } from './hashtag-field';
import { ImageUploader } from './image-uploader';
import { RecipientField } from './recipient-field';
import { RichTextEditor } from './rich-text-editor';
import {
  cooldownSecondsRemaining,
  formReducer,
  initialFormState,
} from './state';
import { SubmitFooter } from './submit-footer';
import { useCreateKudos, type CreateKudosError } from './use-create-kudos';

/**
 * **Viết Kudo modal — P1 MVP assembly (T035)**.
 *
 * Replaces the static visual shell from commit 2bb72ab. Wires every
 * Phase 3 sub-component into a single Dialog overlay with a single
 * `useReducer(formReducer, initialFormState)` driving state.
 *
 * **DOM order** matches spec ID-3:
 *   Title → Recipient (B) → Toolbar + Textarea (C+D) → Hashtag (E) → Footer (H)
 *
 * Image uploader (F) and Anonymous toggle (G) are deferred to Phase 4
 * (US3 / T039–T043) and Phase 7 (US6 / T053–T055) respectively — the
 * static-shell renderings of those sections are intentionally omitted
 * from this P1 MVP so the form state stays tight on the critical path.
 * The "Danh hiệu" field that the Figma frame contains but the spec
 * omits is likewise deferred pending spec reconciliation.
 *
 * **Cooldown ticker** — when the form is in `submitStatus === 'cooldown'`,
 * a `setInterval` fires `COOLDOWN_TICK` once per second so the footer's
 * `Gửi (Ns)` countdown stays live. The interval clears the moment
 * the reducer transitions out of `'cooldown'`.
 *
 * **Submit / cancel flow**:
 *   - Hủy → dispatch RESET → call `onClose()` (the modal stays
 *     unmounted by the parent after `onClose` flips `open` to false).
 *   - Gửi → dispatch SUBMIT_START → call `useCreateKudos.mutate()`.
 *     On success: invalidate cache + dispatch SUBMIT_OK + call
 *     `onClose()`. On error: parse the envelope, surface the toast,
 *     dispatch SUBMIT_ERROR with the code (and `cooldownUntil` when
 *     the server returned `429 rate_limited` with `Retry-After`).
 */
export interface WriteKudoModalProps {
  /** Mount toggle — when false, the Dialog renders nothing (the
   *  reducer stays alive across opens to support draft preservation
   *  in a future iteration; today every open starts from initialFormState). */
  open: boolean;
  /** Called when the user dismisses the modal (Hủy / Esc / backdrop). */
  onClose: () => void;
}

export function WriteKudoModal({ open, onClose }: WriteKudoModalProps) {
  const t = useTranslations('kudosBoard.writeDialog');
  const tErrors = useTranslations('kudosBoard.writeDialog.errors');
  const { show } = useToast();

  const [state, dispatch] = useReducer(formReducer, initialFormState);
  // `showRequiredErrors` flips on after the first Gửi click with a
  // half-filled form, so the inline `aria-invalid` / error copy on
  // each field surfaces only after the user has tried to submit
  // (avoids screaming red on initial render).
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);

  // COOLDOWN_TICK pump — only mounted while the reducer is in
  // 'cooldown'. Clears when the state transitions out.
  useEffect(() => {
    if (state.submitStatus !== 'cooldown') return;
    const id = window.setInterval(() => {
      dispatch({ type: 'COOLDOWN_TICK' });
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.submitStatus]);

  // Browser back-button → close the modal (spec edge 25h). We push a
  // sentinel entry when the modal opens, then pop it on close so the
  // browser's history stack stays consistent with what the user sees.
  // If the user hits the OS back gesture / browser back button while
  // the modal is open, the `popstate` fires, we treat it like Hủy.
  useEffect(() => {
    if (!open) return;
    window.history.pushState({ kudosModal: true }, '');
    const handlePop = () => {
      onClose();
    };
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
    };
  }, [open, onClose]);

  // useCreateKudos — onSuccess closes the modal, onError surfaces the
  // toast + dispatches SUBMIT_ERROR with the right code so the
  // reducer can drive the field-level invalid state.
  const createKudos = useCreateKudos({
    onSuccess: () => {
      dispatch({ type: 'SUBMIT_OK' });
      setShowRequiredErrors(false);
      onClose();
    },
    onError: (err: CreateKudosError) => {
      const cooldownUntil =
        err.retryAfter !== undefined
          ? Date.now() + err.retryAfter * 1000
          : undefined;
      dispatch({
        type: 'SUBMIT_ERROR',
        code: err.code,
        cooldownUntil,
      });

      // Map the error code to the localised Vietnamese toast.
      const tone = 'error' as const;
      switch (err.code) {
        case 'recipient_unknown':
          // Spec edge 25k — the recipient picked at compose time has
          // been deactivated since. Clear the recipient so the user
          // re-picks. We DO NOT set `showRequiredErrors` here because
          // that surfaces the generic "Không được để trống" inline
          // error, which is misleading: the user *did* fill the field,
          // the server just rejected their pick. The toast below
          // ("Người nhận không khả dụng, vui lòng chọn lại") explains
          // the actual reason.
          dispatch({ type: 'SET_RECIPIENT', recipient: null });
          show(tErrors('recipientUnknown'), { tone });
          break;
        case 'mention_unknown':
          // Spec edge 25l — non-blocking. SUBMIT_ERROR already returned
          // submitStatus to 'idle', so Gửi re-enables on the next
          // re-render. (Editor highlight via setMark requires threading
          // the TipTap instance into onError — deferred behind the
          // existing editor ref refactor since the toast alone is the
          // bar the spec sets.)
          show(tErrors('mentionUnknown'), { tone });
          break;
        case 'rate_limited':
          show(
            tErrors('rateLimited', {
              minutes: Math.max(1, Math.ceil((err.retryAfter ?? 60) / 60)),
            }),
            { tone },
          );
          break;
        case 'event_closed':
          show(tErrors('eventClosed'), { tone });
          break;
        case 'invalid_payload':
        case 'kudos_self_send':
        case 'hashtag_unknown':
        case 'image_unknown':
        default:
          show(tErrors('submitFailed'), { tone });
          break;
      }
    },
  });

  const handleSubmit = useCallback(() => {
    setShowRequiredErrors(true);
    // The footer already gates this via isSubmitDisabled — but
    // because state is dispatched synchronously, double-click +
    // post-mutation race conditions can briefly produce an enabled
    // state. Guard one more time before mutating.
    if (!state.recipientId || state.hashtagIds.length === 0) return;

    dispatch({ type: 'SUBMIT_START' });
    const payload: KudosCreateInput = {
      recipientId: state.recipientId,
      message: state.message,
      hashtagIds: state.hashtagIds,
      imagePaths: state.images
        .filter((img) => img.status === 'ready')
        .map((img) => img.storagePath),
      anonymous: state.anonymous,
      anonymousDisplayName: state.anonymous
        ? state.anonymousDisplayName
        : null,
    };
    createKudos.mutate(payload);
  }, [
    state.recipientId,
    state.hashtagIds,
    state.message,
    state.images,
    state.anonymous,
    state.anonymousDisplayName,
    createKudos,
  ]);

  const handleCancel = useCallback(() => {
    // Abort in-flight uploads (spec edge case 25e + US7 Scenario 3).
    state.images.forEach((img) => {
      img.controller?.abort();
    });
    dispatch({ type: 'RESET' });
    setShowRequiredErrors(false);
    onClose();
  }, [state.images, onClose]);

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      title={t('title')}
      panelClassName="!w-[752px] !max-w-[95vw] bg-[var(--color-kudos-card)] !rounded-3xl !p-4 sm:!p-6 md:!p-10"
      titleClassName="block w-full text-center text-2xl leading-8 md:text-[32px] md:leading-10 font-bold text-[var(--color-kudos-card-fg)]"
      headerClassName="mb-0"
      closeLabel={t('cancel')}
      showCloseButton={false}
    >
      <div
        className="flex flex-col gap-6 pt-4 md:gap-8 md:pt-8"
        data-testid="write-kudo-modal"
        data-cooldown-seconds={cooldownSecondsRemaining(state)}
      >
        <RecipientField
          recipientId={state.recipientId}
          recipientLabel={state.recipientLabel}
          onSelect={(recipient) =>
            dispatch({ type: 'SET_RECIPIENT', recipient })
          }
          showRequiredError={showRequiredErrors}
        />

        <AwardTitleField
          value={state.awardTitle}
          onChange={(awardTitle) =>
            dispatch({ type: 'SET_AWARD_TITLE', awardTitle })
          }
          disabled={state.submitStatus === 'pending'}
        />

        <div className="flex w-full flex-col gap-1">
          <RichTextEditor
            onPlainTextChange={(text) =>
              dispatch({ type: 'UPDATE_EDITOR', message: text })
            }
            disabled={state.submitStatus === 'pending'}
          />
          <p className="w-full text-center text-base font-bold leading-6 text-[var(--color-kudos-card-fg)]">
            {t('editorHint')}
          </p>
        </div>

        <HashtagField
          hashtagIds={state.hashtagIds}
          onAdd={(hashtagId) => dispatch({ type: 'ADD_HASHTAG', hashtagId })}
          onRemove={(hashtagId) =>
            dispatch({ type: 'REMOVE_HASHTAG', hashtagId })
          }
          showRequiredError={showRequiredErrors}
        />

        <ImageUploader
          images={state.images}
          onUploadStart={(id, controller) =>
            dispatch({ type: 'IMAGE_UPLOAD_START', id, controller })
          }
          onUploadOk={(id, storagePath) =>
            dispatch({ type: 'IMAGE_UPLOAD_OK', id, storagePath })
          }
          onUploadFail={(id) =>
            dispatch({ type: 'IMAGE_UPLOAD_FAIL', id })
          }
          onRemove={(id) => dispatch({ type: 'IMAGE_REMOVE', id })}
          disabled={state.submitStatus === 'pending'}
        />

        <AnonymousToggle
          anonymous={state.anonymous}
          anonymousDisplayName={state.anonymousDisplayName}
          onToggle={() => dispatch({ type: 'TOGGLE_ANONYMOUS' })}
          onNameChange={(name) =>
            dispatch({ type: 'SET_ANON_NAME', name })
          }
          disabled={state.submitStatus === 'pending'}
          showRequiredError={showRequiredErrors}
        />

        <SubmitFooter
          state={state}
          onCancel={handleCancel}
          onSubmit={handleSubmit}
        />
      </div>
    </Dialog>
  );
}
