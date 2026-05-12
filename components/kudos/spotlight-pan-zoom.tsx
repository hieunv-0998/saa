'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { usePanZoom, type PanZoomMode } from '@/lib/kudos/use-pan-zoom';
import type { SpotlightNode, UserSpotlightDetail } from '@/types/kudos';

interface SpotlightPanZoomProps {
  nodes: readonly SpotlightNode[];
  /** Client-side filter from `SpotlightSearch` — matches dim non-hits. */
  filterQuery: string;
}

const HOVER_DELAY_MS = 300;
const VARIANT_FONT_SIZE: Record<SpotlightNode['variant'], number> = {
  sm: 12,
  md: 16,
  lg: 22,
};

/**
 * `B.7_Spotlight` interactive canvas. Renders nodes as positioned SVG
 * `<text>` elements inside a transformed group so `usePanZoom` can
 * translate + scale the whole cluster. Hover ≥300 ms lazy-fetches the
 * Spotlight detail (TR-004 eager/lazy split); click navigates to the
 * recipient's profile (defensive default if the lazy detail hasn't
 * landed yet — we never block click on the fetch).
 *
 * Client-side filter from `SpotlightSearch` is purely a render concern
 * here: matching nodes get a yellow primary fill + bold; non-matching
 * nodes drop to 30 % opacity. NO API call.
 */
export function SpotlightPanZoom({ nodes, filterQuery }: SpotlightPanZoomProps) {
  const t = useTranslations('kudosBoard.spotlight');
  const router = useRouter();
  const { state, transform, bind, toggleMode } = usePanZoom();
  const [hoveredUserId, setHoveredUserId] = useState<string | null>(null);
  const [hoverDetail, setHoverDetail] = useState<UserSpotlightDetail | null>(
    null,
  );
  const hoverTimer = useRef<number | null>(null);

  // Cleanup hover timer on unmount.
  useEffect(
    () => () => {
      if (hoverTimer.current !== null) {
        window.clearTimeout(hoverTimer.current);
      }
    },
    [],
  );

  // Precompute the dim/match set so the render loop is O(N) over nodes,
  // not O(N²) doing per-render `.toLowerCase().includes()` on each.
  const matchSet = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return null;
    const matches = new Set<string>();
    for (const node of nodes) {
      if (node.name.toLowerCase().includes(q)) matches.add(node.userId);
    }
    return matches;
  }, [filterQuery, nodes]);

  const handleEnter = (node: SpotlightNode) => {
    setHoveredUserId(node.userId);
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/users/${encodeURIComponent(node.userId)}/spotlight-detail`,
        );
        if (!res.ok) return;
        const detail = (await res.json()) as UserSpotlightDetail;
        setHoverDetail(detail);
      } catch {
        // Network error — silently drop the tooltip; the click path
        // still works because it falls back to the user profile.
      }
    }, HOVER_DELAY_MS);
  };

  const handleLeave = () => {
    setHoveredUserId(null);
    setHoverDetail(null);
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const handleClick = (node: SpotlightNode) => {
    // If the hover detail has arrived, navigate to that Kudos; otherwise
    // fall back to the user profile (defensive default).
    if (hoverDetail?.latestKudos?.id) {
      router.push(`/sun-kudos/${hoverDetail.latestKudos.id}`);
      return;
    }
    router.push(`/users/${node.userId}`);
  };

  const otherMode: PanZoomMode = state.mode === 'pan' ? 'zoom' : 'pan';

  return (
    <div className="relative">
      <div className="absolute right-2 top-2 z-10">
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={toggleMode}
          aria-label={t('panZoomAria')}
          title={`${t('panZoomTooltip')} (${otherMode})`}
          data-testid="spotlight-mode-toggle"
        >
          {state.mode === 'pan' ? '✥' : '⊙'}
        </Button>
      </div>
      <div
        className="relative h-[420px] w-full overflow-hidden rounded bg-[var(--color-kudos-overlay-bg)] touch-none"
        data-testid="spotlight-canvas"
        {...bind}
      >
        <svg
          viewBox="-400 -240 800 480"
          preserveAspectRatio="xMidYMid meet"
          className="block h-full w-full"
        >
          <g
            style={{
              transform,
              transformOrigin: '0 0',
            }}
          >
            {nodes.map((node) => {
              const isMatch = matchSet === null || matchSet.has(node.userId);
              return (
                <text
                  key={node.userId}
                  x={node.x}
                  y={node.y}
                  fontSize={VARIANT_FONT_SIZE[node.variant]}
                  fontWeight={node.variant === 'lg' ? 700 : 500}
                  fill={
                    isMatch
                      ? 'var(--color-primary)'
                      : 'var(--color-text-on-dark)'
                  }
                  opacity={isMatch ? 1 : 0.3}
                  style={{ cursor: 'pointer', userSelect: 'none' }}
                  data-testid={`spotlight-node-${node.userId}`}
                  onMouseEnter={() => handleEnter(node)}
                  onMouseLeave={handleLeave}
                  onClick={() => handleClick(node)}
                  textAnchor="middle"
                >
                  {node.name}
                </text>
              );
            })}
          </g>
        </svg>
        {hoveredUserId && hoverDetail ? (
          <div
            role="tooltip"
            className="pointer-events-none absolute bottom-3 left-3 max-w-xs rounded bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-text-on-dark)] shadow-lg"
          >
            <div className="font-bold text-[var(--color-primary)]">
              {hoverDetail.user.fullName}
            </div>
            {hoverDetail.latestKudos ? (
              <div className="mt-1 text-[var(--color-text-on-dark)]/80">
                {hoverDetail.latestKudos.senderName} →{' '}
                {hoverDetail.user.fullName.split(' ').slice(-1)[0]}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
