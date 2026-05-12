'use client';

import { useState } from 'react';
import { WriteKudoModal } from '@/components/kudos/write-kudo-modal/write-kudo-modal';

/**
 * **TEMP dev-only preview route** for the Viết Kudo modal's static
 * visual shell. Renders the modal centered on a dark backdrop so
 * Playwright / the developer can exercise it for the
 * /momorph.implement-ui visual comparison against Figma frame
 * `ihQ26W78P2`. Delete or gate behind a NODE_ENV check before merging
 * the proper modal mount in `compose-cta.tsx` per `plan.md` Phase 2
 * step 16 (now T037).
 */
export default function VietKudoPreview() {
  const [open, setOpen] = useState(true);
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#0f0f0f] p-10">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded bg-[#FFEA9E] px-6 py-3 font-bold text-[var(--color-kudos-card-fg)]"
      >
        Open Viết Kudo modal
      </button>
      <WriteKudoModal open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
