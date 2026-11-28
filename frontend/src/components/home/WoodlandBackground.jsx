import { useEffect, useRef } from 'react';
import { paintWoodland } from './woodlandScene';
import './WoodlandBackground.css';

export default function WoodlandBackground({ landingRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const landing = landingRef.current;
    const canvas = canvasRef.current;
    if (!landing || !canvas || !window.CanvasRenderingContext2D) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = null;
    let renderedProgress;
    let lastDrawTime = 0;

    function draw(time) {
      frame = null;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const pixelWidth = Math.round(width * scale);
      const pixelHeight = Math.round(height * scale);

      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);

      const { top, bottom } = landing.getBoundingClientRect();
      const pageTravel = Math.max(1, landing.offsetHeight - height * 0.65);
      const targetProgress = Math.min(1, Math.max(0, -top / pageTravel));
      const previousProgress = renderedProgress ?? targetProgress;
      const remaining = targetProgress - previousProgress;
      const elapsed = Math.min(34, time - lastDrawTime);
      const blend = motionPreference.matches || Math.abs(remaining) < 0.0005
        ? 1
        : 1 - Math.exp(-elapsed / 50);
      renderedProgress = previousProgress + remaining * blend;
      lastDrawTime = time;
      canvas.style.opacity = Math.min(1, Math.max(0, bottom / (height * 0.5)));
      paintWoodland(context, width, height, renderedProgress, motionPreference.matches);

      if (blend < 1) scheduleDraw();
    }

    function scheduleDraw() {
      if (frame === null) frame = window.requestAnimationFrame(draw);
    }

    scheduleDraw();
    window.addEventListener('scroll', scheduleDraw, { passive: true });
    window.addEventListener('resize', scheduleDraw);
    motionPreference.addEventListener('change', scheduleDraw);

    return () => {
      window.removeEventListener('scroll', scheduleDraw);
      window.removeEventListener('resize', scheduleDraw);
      motionPreference.removeEventListener('change', scheduleDraw);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [landingRef]);

  return <canvas ref={canvasRef} className="landing-woodland" aria-hidden="true" />;
}
