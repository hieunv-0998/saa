'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { usePanZoom } from '@/lib/kudos/use-pan-zoom';
import type { SpotlightNode, UserSpotlightDetail } from '@/types/kudos';

interface SpotlightPanZoomProps {
  nodes: readonly SpotlightNode[];
  /** Client-side filter from `SpotlightSearch` — matches dim non-hits. */
  filterQuery: string;
}

const HOVER_DELAY_MS = 300;
// Figma B.7_Spotlight text nodes are Bold Montserrat at ~6.66–7.93px
// (e.g. node 2940:14186: 6.656px, node 2995:15945: 7.937px). The SVG
// uses viewBox units; with the current viewBox -390 -220 780 500 fitted
// into the ~1140×548 panel, the meet-scale is ~1.10, so 6–8 viewBox
// units render at ~6.6–8.8 actual px — matching Figma directly.
const VARIANT_FONT_SIZE: Record<SpotlightNode['variant'], number> = {
  sm: 6,
  md: 7,
  lg: 8,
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
// Discrete zoom step for the +/- buttons. Roughly +20% / -20% per click,
// clamped by usePanZoom's [0.4, 3] range.
const ZOOM_STEP = 0.2;

export function SpotlightPanZoom({ nodes, filterQuery }: SpotlightPanZoomProps) {
  const t = useTranslations('kudosBoard.spotlight');
  const router = useRouter();
  const { transform, bind, zoomBy } = usePanZoom();
  // Strip onWheel from the bound handlers — scroll-wheel zoom is now
  // replaced by explicit +/- buttons (see render below). Keep pointer
  // pan behavior intact.
  const panBind = {
    onPointerDown: bind.onPointerDown,
    onPointerMove: bind.onPointerMove,
    onPointerUp: bind.onPointerUp,
  };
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

  // Network constellation edges — for each node, connect to its 2
  // nearest neighbors. Renders as thin low-opacity gold lines BEHIND
  // the names, giving the board a sparse-network feel without
  // overpowering the typography. O(N²) precompute; memoized so it only
  // runs when the node set changes.
  const edges = useMemo(() => {
    const NEIGHBORS_PER_NODE = 2;
    const seen = new Set<string>();
    const out: Array<{ key: string; x1: number; y1: number; x2: number; y2: number }> = [];
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const distances = nodes
        .map((b, j) => ({
          j,
          d: i === j ? Infinity : Math.hypot(b.x - a.x, b.y - a.y),
        }))
        .sort((p, q) => p.d - q.d)
        .slice(0, NEIGHBORS_PER_NODE);
      for (const { j } of distances) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const b = nodes[j];
        out.push({ key, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    }
    return out;
  }, [nodes]);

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

  return (
    <div className="relative h-full w-full">
      {/* Pan/zoom controls — Figma B.7.2_Pan zoom marker sits at the
          bottom-right corner of the panel (~30×30 area). Buttons kept
          small + unobtrusive so they don't clutter the Figma layout
          while preserving accessibility. */}
      <div className="absolute bottom-6 right-6 z-20 flex flex-col gap-2">
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={() => zoomBy(ZOOM_STEP)}
          aria-label={t('zoomInAria')}
          title={t('zoomInTooltip')}
          data-testid="spotlight-zoom-in"
          className="h-8 w-8 p-0 opacity-70 hover:opacity-100"
        >
          <span aria-hidden="true" className="text-base leading-none">+</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={() => zoomBy(-ZOOM_STEP)}
          aria-label={t('zoomOutAria')}
          title={t('zoomOutTooltip')}
          data-testid="spotlight-zoom-out"
          className="h-8 w-8 p-0 opacity-70 hover:opacity-100"
        >
          <span aria-hidden="true" className="text-base leading-none">−</span>
        </Button>
      </div>
      <div
        className="relative h-full w-full overflow-hidden touch-none bg-transparent"
        data-testid="spotlight-canvas"
        {...panBind}
      >
        <svg
          viewBox="-390 -220 780 500"
          preserveAspectRatio="xMidYMid meet"
          className="block h-full w-full"
        >
          <g
            style={{
              transform,
              transformOrigin: '0 0',
            }}
          >
            {/* Network connection lines — rendered first so they paint
                BEHIND the name labels. */}
            {edges.map((e) => (
              <line
                key={e.key}
                x1={e.x1}
                y1={e.y1}
                x2={e.x2}
                y2={e.y2}
                stroke="var(--color-primary)"
                strokeWidth={0.4}
                opacity={0.15}
                pointerEvents="none"
              />
            ))}
            {/* Node anchor dots — small gold circles behind each name. */}
            {nodes.map((node) => (
              <circle
                key={`${node.userId}-dot`}
                cx={node.x}
                cy={node.y - 2}
                r={1.5}
                fill="var(--color-primary)"
                opacity={0.4}
                pointerEvents="none"
              />
            ))}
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
