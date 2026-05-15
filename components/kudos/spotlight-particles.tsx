'use client';

import { useEffect, useMemo, useState } from 'react';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import type { ISourceOptions } from '@tsparticles/engine';

/**
 * Ambient particle background for the `B.7_Spotlight` board.
 *
 * Each particle has a finite life: it fades in, drifts, then fades out
 * and dies. The slim bundle keeps the particle count topped up (no
 * external emitter plugin needed), so the effect is a continuous soft
 * twinkle / constellation behind the names — adding the dynamic motion
 * hinted at by Figma node `2940:14173 Root further mo rong 1` that a
 * static background image alone cannot reproduce.
 */
export function SpotlightParticles() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => setReady(true));
  }, []);

  const options = useMemo<ISourceOptions>(
    () => ({
      fullScreen: { enable: false },
      background: { color: { value: 'transparent' } },
      detectRetina: true,
      fpsLimit: 60,
      particles: {
        number: {
          value: 90,
          density: { enable: true, width: 1200, height: 540 },
        },
        color: { value: ['#FFEA9E', '#FFD777', '#FFFFFF'] },
        shape: { type: 'circle' },
        opacity: {
          value: { min: 0.25, max: 0.95 },
          animation: {
            enable: true,
            speed: 0.6,
            startValue: 'min',
            destroy: 'min',
            sync: false,
          },
        },
        size: {
          value: { min: 1, max: 2.6 },
          animation: {
            enable: true,
            speed: 1.5,
            startValue: 'min',
            destroy: 'max',
            sync: false,
          },
        },
        move: {
          enable: true,
          speed: { min: 0.15, max: 0.6 },
          direction: 'none',
          random: true,
          straight: false,
          outModes: { default: 'out' },
          drift: { min: -0.2, max: 0.2 },
        },
        // Lifespan: born → live a few seconds → die. Slim keeps the
        // population at `number.value` so dead particles are replaced
        // continuously — produces the soft twinkle without depending
        // on the (non-slim) emitters plugin.
        life: {
          count: 1,
          duration: { value: { min: 4, max: 9 }, sync: false },
          delay: { value: { min: 0, max: 2 }, sync: false },
        },
        links: {
          enable: true,
          color: '#998C5F',
          distance: 130,
          opacity: 0.22,
          width: 0.7,
          triangles: { enable: false },
        },
      },
      interactivity: {
        detectsOn: 'parent',
        events: { resize: { enable: true } },
      },
    }),
    [],
  );

  if (!ready) return null;

  return (
    <Particles
      id="spotlight-particles"
      options={options}
      className="absolute inset-0"
    />
  );
}
