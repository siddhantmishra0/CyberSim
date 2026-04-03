import { useEffect, useRef } from 'react';

/**
 * FlashlightCursor
 * Renders a radial-gradient overlay that follows the mouse, creating a
 * "flashlight in the dark" effect. Pointer-events: none so it never
 * blocks clicks or hovers on the content beneath.
 */
export default function FlashlightCursor() {
  const overlayRef = useRef(null);
  const dotRef     = useRef(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const dot     = dotRef.current;
    if (!overlay || !dot) return;

    let rafId;
    let mouseX = -300, mouseY = -300;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const render = () => {
      // Gradient: transparent circle (flashlight beam) → dark overlay
      overlay.style.background = `radial-gradient(
        circle 600px at ${mouseX}px ${mouseY}px,
        transparent            0%,
        rgba(0, 0, 8, 0.55)   65%,
        rgba(0, 0, 8, 0.88)  100%
      )`;

      // Small glowing dot at cursor centre
      dot.style.transform = `translate(${mouseX - 6}px, ${mouseY - 6}px)`;

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', onMove);
    rafId = requestAnimationFrame(render);

    // Activate scoped cursor:none via body class
    document.body.classList.add('flashlight-active');

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId);
      document.body.classList.remove('flashlight-active');
    };
  }, []);

  return (
    <>
      {/* Dark vignette with flashlight hole */}
      <div
        ref={overlayRef}
        style={{
          position      : 'fixed',
          inset         : 0,
          pointerEvents : 'none',
          zIndex        : 9998,
          transition    : 'background 0.05s linear',
        }}
      />
      {/* Glowing cursor dot */}
      <div
        ref={dotRef}
        style={{
          position      : 'fixed',
          top           : 0,
          left          : 0,
          width         : '12px',
          height        : '12px',
          borderRadius  : '50%',
          background    : 'rgba(0, 210, 255, 0.9)',
          boxShadow     : '0 0 8px 3px rgba(0, 210, 255, 0.6), 0 0 20px 6px rgba(0, 210, 255, 0.25)',
          pointerEvents : 'none',
          zIndex        : 9999,
          willChange    : 'transform',
        }}
      />
    </>
  );
}
