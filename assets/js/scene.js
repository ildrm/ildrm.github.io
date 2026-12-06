// Orthographic projection of a (2, 3) torus knot. Draw only when the angle changes.
(() => {
  const figure = document.querySelector('.form-study');
  if (!figure) return;
  const canvas = figure.querySelector('canvas');
  const control = figure.querySelector('input');
  const output = figure.querySelector('output');
  const context = canvas.getContext('2d');
  if (!context) return;

  const tau = Math.PI * 2;
  const point = t => [
    (2 + 0.85 * Math.cos(3 * t)) * Math.cos(2 * t),
    (2 + 0.85 * Math.cos(3 * t)) * Math.sin(2 * t),
    1.1 * Math.sin(3 * t)
  ];
  const unit = vector => vector.map(n => n / Math.hypot(...vector));
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

  let geometry;
  function buildKnot() {
    const bands = [];
    for (let i = 0; i < 204; i++) {
      const t = tau * i / 204;
      const center = point(t);
      const next = point(t + 0.001);
      const tangent = unit(next.map((v, k) => v - center[k]));
      const across = unit(cross(tangent, [0, 0, 1]));
      const up = cross(tangent, across);
      const vertices = Array.from({ length: 68 }, (_, j) => {
        const a = tau * j / 68;
        const normal = across.map((n, k) => n * Math.cos(a) + up[k] * Math.sin(a));
        return center.map((v, k) => v + 0.48 * normal[k]);
      });
      bands.push({ vertices, center, tangent, orange: i >= 15 && i < 46 });
    }
    return bands;
  }

  function draw(degrees) {
    geometry ??= buildKnot();
    const turn = (degrees - 18) * Math.PI / 180;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    const project = ([x, y, z]) => {
      const horizontal = x * cos - y * sin;
      const vertical = x * sin + y * cos;
      return [horizontal, -vertical * 0.84 + z * 0.54, vertical * 0.54 + z * 0.84];
    };
    const bands = geometry.map(({ vertices, center, tangent, orange }) => ({
      ring: vertices.map(project), depth: project(center)[2], facing: Math.abs(project(tangent)[2]), orange
    }));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.parentElement.clientWidth * ratio));
    const height = Math.round(width * 0.71);
    canvas.width = width;
    canvas.height = height;
    const points = bands.flatMap(band => band.ring);
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const scale = Math.min(width * 0.90 / (right - left), height * 0.94 / (bottom - top));
    context.translate((width - scale * (left + right)) / 2, (height - scale * (top + bottom)) / 2);
    context.scale(scale, scale);
    context.lineWidth = 0.017;
    context.lineJoin = 'round';
    bands.sort((a, b) => a.depth - b.depth).forEach(({ ring, depth, facing, orange }) => {
      context.beginPath();
      ring.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
      context.closePath();
      const tone = Math.round(160 + 48 * facing + 10 * depth);
      context.fillStyle = orange ? `rgb(${tone + 24}, ${tone - 90}, ${tone - 137})` : `rgb(${tone}, ${tone + 2}, ${tone - 8})`;
      context.strokeStyle = orange ? '#933417' : '#262922';
      context.fill();
      context.stroke();
    });
    canvas.hidden = false;
    figure.querySelector('.study-image').hidden = true;
    output.value = degrees + '°';
  }

  control.addEventListener('input', () => draw(Number(control.value)));
  figure.querySelector('.study-controls').hidden = false;
})();
