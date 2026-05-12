/**
 * Pure constants shared between the server-only upload service
 * (`lib/uploads/kudos-images.ts`) and client-side consumers (the
 * `<ImageUploader />` component, T041). Keeping them in their own
 * `'server-only'`-free module lets the client import them without
 * tripping the build-time guard.
 *
 * Spec sources:
 *   - FR-009 + US3 Scenario 5: `image/jpeg`, `image/png` only
 *   - Plan OQ-P5: 10 MiB per file
 */

export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
