import type { UserSummary } from '@/types/kudos';
import {
  ANON_DISPLAY_NAME_MAX_LENGTH,
  KUDOS_HASHTAGS_MAX_PER_KUDOS,
  KUDOS_HASHTAGS_MIN_PER_KUDOS,
  KUDOS_IMAGES_MAX_PER_KUDOS,
  KUDOS_MESSAGE_MAX_LENGTH,
  KUDOS_MESSAGE_MIN_LENGTH,
} from '@/lib/kudos/validation';

/**
 * The Viết Kudo modal's single source of truth — a `useReducer` over
 * this state machine drives every form interaction in
 * `write-kudo-modal.tsx` (T025).
 *
 * **Design**: a `useState`-per-field shape would have 8+ pieces of
 * state plus the cross-field invariants (anonymous-implies-name,
 * submit-disabled-derivation, in-flight-upload gate), which is
 * exactly the surface a reducer + selectors collapses neatly.
 * Selectors live alongside the reducer so consumers never have to
 * re-derive the gates manually.
 */

export type UploadStatus = 'uploading' | 'ready' | 'failed';

export interface ImageRef {
  /** Same as `storagePath`; comes back from `POST /api/uploads/kudos-images`. */
  id: string;
  storagePath: string;
  status: UploadStatus;
  /** Lifetime-of-the-mutation AbortController so Hủy can cancel the
   *  in-flight upload (US7 / spec edge case "in-flight image uploads
   *  when Hủy clicked"). */
  controller?: AbortController;
}

export type SubmitStatus = 'idle' | 'pending' | 'cooldown';

export interface FormState {
  recipientId: string | null;
  /** Display name to render in the picker — the API id is the
   *  canonical reference, but the input shows the label. */
  recipientLabel: string;
  /** Free-text award title ("Danh hiệu") shown above the editor.
   *  Currently UI-only — not threaded into the submit payload. */
  awardTitle: string;
  /** Plain-text shadow of the editor for length-validation only. The
   *  full TipTap doc lives inside the editor instance and is read at
   *  submit time via `editor.storage.markdown.getMarkdown()`. */
  message: string;
  /** UUIDs of selected hashtags (1..5). */
  hashtagIds: string[];
  /** Uploaded image refs (0..5). Each has a status to gate submit. */
  images: ImageRef[];
  anonymous: boolean;
  anonymousDisplayName: string;
  submitStatus: SubmitStatus;
  /** Unix-ms when the rate-limit cooldown expires. Non-null while
   *  submitStatus === 'cooldown' — the COOLDOWN_TICK action drives
   *  the cooldown counter in the H.2 button label (spec edge 25i). */
  cooldownUntil: number | null;
  /** Surfaces inline errors / toast keys after a failed submit. */
  lastErrorCode: string | null;
}

export const initialFormState: FormState = {
  recipientId: null,
  recipientLabel: '',
  awardTitle: '',
  message: '',
  hashtagIds: [],
  images: [],
  anonymous: false,
  anonymousDisplayName: '',
  submitStatus: 'idle',
  cooldownUntil: null,
  lastErrorCode: null,
};

// ---------------------------------------------------------------------------
// Actions — every user-initiated transition has one. Exhaustively unit-tested.
// ---------------------------------------------------------------------------

export type FormAction =
  | { type: 'SET_RECIPIENT'; recipient: UserSummary | null }
  | { type: 'SET_AWARD_TITLE'; awardTitle: string }
  | { type: 'UPDATE_EDITOR'; message: string }
  | { type: 'ADD_HASHTAG'; hashtagId: string }
  | { type: 'REMOVE_HASHTAG'; hashtagId: string }
  | { type: 'IMAGE_UPLOAD_START'; id: string; controller: AbortController }
  | { type: 'IMAGE_UPLOAD_OK'; id: string; storagePath: string }
  | { type: 'IMAGE_UPLOAD_FAIL'; id: string }
  | { type: 'IMAGE_REMOVE'; id: string }
  | { type: 'TOGGLE_ANONYMOUS' }
  | { type: 'SET_ANON_NAME'; name: string }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_OK' }
  | { type: 'SUBMIT_ERROR'; code: string; cooldownUntil?: number }
  | { type: 'COOLDOWN_TICK' }
  | { type: 'RESET' };

export function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_RECIPIENT':
      return {
        ...state,
        recipientId: action.recipient?.id ?? null,
        recipientLabel: action.recipient?.fullName ?? '',
      };

    case 'SET_AWARD_TITLE':
      return { ...state, awardTitle: action.awardTitle };

    case 'UPDATE_EDITOR':
      return { ...state, message: action.message };

    case 'ADD_HASHTAG':
      if (state.hashtagIds.includes(action.hashtagId)) return state;
      if (state.hashtagIds.length >= KUDOS_HASHTAGS_MAX_PER_KUDOS) {
        // Spec ID-17 / ID-53: a 6th-pick attempt surfaces an error but
        // does NOT mutate the state. The consumer renders the toast.
        return state;
      }
      return { ...state, hashtagIds: [...state.hashtagIds, action.hashtagId] };

    case 'REMOVE_HASHTAG':
      return {
        ...state,
        hashtagIds: state.hashtagIds.filter((id) => id !== action.hashtagId),
      };

    case 'IMAGE_UPLOAD_START':
      if (state.images.length >= KUDOS_IMAGES_MAX_PER_KUDOS) return state;
      return {
        ...state,
        images: [
          ...state.images,
          {
            id: action.id,
            storagePath: '',
            status: 'uploading',
            controller: action.controller,
          },
        ],
      };

    case 'IMAGE_UPLOAD_OK':
      return {
        ...state,
        images: state.images.map((img) =>
          img.id === action.id
            ? { ...img, storagePath: action.storagePath, status: 'ready' }
            : img,
        ),
      };

    case 'IMAGE_UPLOAD_FAIL':
      return {
        ...state,
        images: state.images.map((img) =>
          img.id === action.id ? { ...img, status: 'failed' } : img,
        ),
      };

    case 'IMAGE_REMOVE':
      return {
        ...state,
        images: state.images.filter((img) => img.id !== action.id),
      };

    case 'TOGGLE_ANONYMOUS':
      return {
        ...state,
        anonymous: !state.anonymous,
        // When toggling off, clear the name so the next "on" toggle
        // starts from empty rather than re-using stale input.
        anonymousDisplayName: state.anonymous ? '' : state.anonymousDisplayName,
      };

    case 'SET_ANON_NAME':
      return {
        ...state,
        anonymousDisplayName: action.name.slice(
          0,
          ANON_DISPLAY_NAME_MAX_LENGTH,
        ),
      };

    case 'SUBMIT_START':
      return { ...state, submitStatus: 'pending', lastErrorCode: null };

    case 'SUBMIT_OK':
      return { ...initialFormState };

    case 'SUBMIT_ERROR':
      if (action.code === 'rate_limited' && action.cooldownUntil) {
        return {
          ...state,
          submitStatus: 'cooldown',
          cooldownUntil: action.cooldownUntil,
          lastErrorCode: action.code,
        };
      }
      return { ...state, submitStatus: 'idle', lastErrorCode: action.code };

    case 'COOLDOWN_TICK': {
      if (
        state.submitStatus !== 'cooldown' ||
        state.cooldownUntil === null ||
        Date.now() >= state.cooldownUntil
      ) {
        return {
          ...state,
          submitStatus: 'idle',
          cooldownUntil: null,
        };
      }
      // No state change while the cooldown is still active — the
      // consumer reads `state.cooldownUntil` and computes the
      // remaining seconds itself for the label.
      return state;
    }

    case 'RESET':
      return { ...initialFormState };

    default:
      // Exhaustiveness check — TypeScript narrows `action` to `never`
      // here. If a new action type is added without a corresponding
      // case, the cast below becomes a compile error.
      action satisfies never;
      return state;
  }
}

// ---------------------------------------------------------------------------
// Selectors — derived state read by the modal's footer + sub-components.
// ---------------------------------------------------------------------------

/**
 * The single boolean H.2 `Gửi` consumes for `disabled`. True when any
 * of:
 *   - submit is already in flight (prevent double-submit, TR-001),
 *   - the cooldown window from a recent 429 is still active,
 *   - any of the 3 required fields is empty (FR-002),
 *   - an image upload is still in flight or failed (FR-003 + spec
 *     edge case "in-flight uploads when Gửi clicked"),
 *   - anonymous is on but the display name is empty (FR-010 cross-field).
 */
export function isSubmitDisabled(state: FormState): boolean {
  if (state.submitStatus === 'pending') return true;
  if (state.submitStatus === 'cooldown') return true;

  if (!state.recipientId) return true;
  if (
    state.message.length < KUDOS_MESSAGE_MIN_LENGTH ||
    state.message.length > KUDOS_MESSAGE_MAX_LENGTH
  ) {
    return true;
  }
  if (
    state.hashtagIds.length < KUDOS_HASHTAGS_MIN_PER_KUDOS ||
    state.hashtagIds.length > KUDOS_HASHTAGS_MAX_PER_KUDOS
  ) {
    return true;
  }

  if (hasInFlightUploads(state) || hasFailedUploads(state)) return true;

  if (state.anonymous && state.anonymousDisplayName.length === 0) return true;

  return false;
}

export function hasInFlightUploads(state: FormState): boolean {
  return state.images.some((img) => img.status === 'uploading');
}

export function hasFailedUploads(state: FormState): boolean {
  return state.images.some((img) => img.status === 'failed');
}

/** Remaining seconds the cooldown ticker shows on the H.2 label. Clamps
 *  to ≥0 so the UI never renders a negative number. */
export function cooldownSecondsRemaining(state: FormState): number {
  if (state.submitStatus !== 'cooldown' || state.cooldownUntil === null) {
    return 0;
  }
  return Math.max(0, Math.ceil((state.cooldownUntil - Date.now()) / 1000));
}
