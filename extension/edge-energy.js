// Living filaments stay inside the viewport perimeter; the document stays still.
export function createEdgeEnergy(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'edge-energy';
  host.append(canvas);
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, request = 0, active = false, disposed = false;
  let elapsed = 0, previous = 0, arrival = 0;
  const colors = ['111,220,255', '185,158,255', '125,245,218'];

  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const surge = Math.exp(-(time - arrival) / 2.4);
    // Four independently drifting currents, each with a soft wake and fine core.
    for (let edge = 0; edge < 4; edge++) {
      const length = edge % 2 ? height : width;
      ctx.save();
      if (edge === 1) {ctx.translate(width, 0); ctx.rotate(Math.PI / 2);}
      if (edge === 2) {ctx.translate(width, height); ctx.rotate(Math.PI);}
      if (edge === 3) {ctx.translate(0, height); ctx.rotate(-Math.PI / 2);}
      for (let strand = 0; strand < 3; strand++) {
        const phase = time * (0.16 + strand * 0.025) + edge * 1.7 + strand * 2.1;
        const center = length * (0.5 + 0.42 * Math.sin(phase));
        const reach = Math.min(length * 0.65, 620);
        const color = colors[(edge + strand) % colors.length];
        const strength = (0.32 + 0.18 * Math.sin(time * 0.7 + edge + strand)) + surge * 0.3;
        const glow = ctx.createLinearGradient(center - reach, 0, center + reach, 0);
        glow.addColorStop(0, `rgba(${color},0)`);
        glow.addColorStop(0.5, `rgba(${color},${strength})`);
        glow.addColorStop(1, `rgba(${color},0)`);
        ctx.beginPath();
        for (let x = 0; x <= length + 8; x += 8) {
          const envelope = Math.exp(-Math.pow((x - center) / (reach * 0.65), 2));
          const wave = Math.sin(x * 0.009 - time * 0.65 + strand * 2)
            + 0.4 * Math.sin(x * 0.023 + time * 0.4 + edge);
          const y = 3 + strand * 2 + envelope * (6 + 4 * wave + surge * 4);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = glow;
        ctx.lineWidth = 15; ctx.globalAlpha = 0.12; ctx.stroke();
        ctx.lineWidth = 6; ctx.globalAlpha = 0.26; ctx.stroke();
        ctx.lineWidth = 1.1; ctx.globalAlpha = 0.85; ctx.stroke();
      }
      // A few tiny glints follow the current, fading in and out without flashing.
      for (let mote = 0; mote < 3; mote++) {
        const phase = time * 0.055 + mote * 2.1 + edge * 0.8;
        const x = length * (0.5 + 0.48 * Math.sin(phase));
        const y = 5 + 9 * (0.5 + 0.5 * Math.sin(time * 0.4 + mote + edge));
        const alpha = Math.pow(0.5 + 0.5 * Math.sin(time * 0.9 + mote * 3 + edge), 3);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 7);
        glow.addColorStop(0, 'rgba(220,250,255,0.8)');
        glow.addColorStop(0.2, 'rgba(135,224,255,0.35)');
        glow.addColorStop(1, 'rgba(135,224,255,0)');
        ctx.globalAlpha = alpha; ctx.fillStyle = glow;
        ctx.fillRect(x - 7, y - 7, 14, 14);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (!active || disposed || document.hidden) return;
    request = requestAnimationFrame(tick);
    if (now - previous < 33) return;
    elapsed += Math.min((now - previous) / 1000, 0.05);
    previous = now;
    draw(elapsed);
  }
  function sync() {
    cancelAnimationFrame(request);
    previous = performance.now();
    if (active && !disposed && !document.hidden && ctx) request = requestAnimationFrame(tick);
    else ctx?.clearRect(0, 0, width, height);
  }
  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  return {
    setActive(value) {active = value; sync();},
    arrive() {arrival = elapsed;},
    dispose() {
      disposed = true; sync();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', sync);
      canvas.remove();
    }
  };
}
