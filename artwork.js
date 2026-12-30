// Build a tube around a parametric curve. Each ring is perpendicular to
// the tangent, so dragging rotates a fixed mesh rather than a flat drawing.
(() => {
  const {sin, cos, hypot, PI} = Math;
  const canvas = document.querySelector('#sculpture');
  const ctx = canvas.getContext('2d');
  const shapes = [
    {
      name: 'Trefoil knot', radius: .83, tilt: .55, turn: -.23, roll: .12,
      curve: t => [sin(t) + 2 * sin(2*t), cos(t) - 2 * cos(2*t), -sin(3*t)]
    },
    {
      name: 'Twisted ring', radius: .85, tilt: -.72, turn: .2, roll: -.45,
      curve: t => [2.45*cos(t), 2.45*sin(t), 1.15*sin(4*t)]
    },
    {
      name: 'Cinquefoil knot', radius: .61, tilt: .58, turn: .3, roll: -.08,
      curve: t => [(2.4+cos(5*t))*cos(2*t), (2.4+cos(5*t))*sin(2*t), sin(5*t)]
    }
  ];
  const rings = 176, sides = 40;
  function tube({curve, radius}) {
    const points = [];
    for (let i = 0; i < rings; i++) {
      const t = i * 2*PI / rings;
      const [x,y,z] = curve(t);
      const a = curve(t + .001), b = curve(t - .001);
      const [dx,dy,dz] = a.map((v,k) => v - b[k]);
      const angle = Math.atan2(dy, dx);
      const slope = Math.atan2(dz, hypot(dx,dy));
      for (let j = 0; j < sides; j++) {
        const u = j * 2*PI / sides;
        const r = radius*cos(u), s = radius*sin(u);
        points.push([
          x - r*sin(angle) - s*cos(angle)*sin(slope),
          y + r*cos(angle) - s*sin(angle)*sin(slope),
          z + s*cos(slope)
        ]);
      }
    }
    return points;
  }
  let mesh, tilt, turn, roll, index = 0;
  function draw() {
    const points = mesh.map(([x,y,z]) => {
      const a = x*cos(turn) + z*sin(turn), b = z*cos(turn) - x*sin(turn);
      const c = y*cos(tilt) - b*sin(tilt), d = b*cos(tilt) + y*sin(tilt);
      return [a*cos(roll) - c*sin(roll), c*cos(roll) + a*sin(roll), d];
    });
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const scale = Math.min(1120/(right-left), 785/(bottom-top));
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(600,400);
    ctx.scale(scale,scale);
    ctx.translate(-(left+right)/2,-(top+bottom)/2);

    // Cull the back faces and paint the visible quads from far to near.
    const faces = [];
    points.forEach((a,i) => {
      const j = (i+1)%sides === 0 ? i+1-sides : i+1;
      const b = points[j], c = points[(j+sides)%points.length], d = points[(i+sides)%points.length];
      if ((b[0]-a[0])*(d[1]-a[1]) > (b[1]-a[1])*(d[0]-a[0])) {
        faces.push([a,b,c,d,a[2]+b[2]+c[2]+d[2]]);
      }
    });
    faces.sort((a,b) => a[4] - b[4]);
    ctx.lineWidth = 1.95 / scale;
    ctx.strokeStyle = '#fa4813';
    ctx.fillStyle = '#fff7eb';
    ctx.lineJoin = 'round';
    for (const [a,b,c,d] of faces) {
      ctx.beginPath();
      ctx.moveTo(a[0],a[1]);
      ctx.lineTo(b[0],b[1]);
      ctx.lineTo(c[0],c[1]);
      ctx.lineTo(d[0],d[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  function show(i) {
    const shape = shapes[i];
    ({tilt,turn,roll} = shape);
    mesh = tube(shape);
    document.querySelector('figcaption span').textContent = 'Fig. 0' + (i+1) + '  /  ' + shape.name;
    canvas.setAttribute('aria-label', 'Orange wireframe ' + shape.name + '. Drag or use the arrow keys to rotate.');
    draw();
  }
  document.querySelector('figcaption button').onclick = () => {
    index = (index + 1) % shapes.length;
    show(index);
  };
  let lastX, lastY, frame;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
  };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    turn += (e.clientX - lastX) * .01;
    tilt -= (e.clientY - lastY) * .01;
    lastX = e.clientX;
    lastY = e.clientY;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  canvas.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    turn += (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')) * .16;
    tilt += (Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')) * .16;
    draw();
  };
  show(0);

  // Project covers are stylized illustrations, independent of the demos.
  const cover = name => document.querySelector('.' + name + ' .illustration');
  function lines(count, path) {
    return Array.from({length:count}, (_,i) => path(i)).join('');
  }
  cover('verse').innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.35">' +
    lines(46, i => {
      const t = i / 45;
      const d = lines(301, j => {
        const x = 2*j;
        const y = 92 + 65*(t-.5) + 48*sin(.021*x-4*t) + 22*sin(.034*x+3*t);
        return (j ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      });
      return '<path d="'+ d +'"/>';
    }) + '</g>';

  cover('hrv').innerHTML = `
    <defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M0 18V0H18" stroke="currentColor" fill="none" opacity=".26"/>
    </pattern></defs>
    <rect width="600" height="180" fill="url(#grid)"/>
    <g stroke="currentColor" stroke-linejoin="round" stroke-width="3" fill="none">
    ${lines(4, i => `<g transform="translate(${i*188-24} 0)">
      <path d="M0 100h23q7 0 13-9t13 0q5 9 12 9h10l7 14 12-92 11 129 11-51h12c18 0 14-29 30-29s9 29 34 29"/>
      <circle cx="90" cy="22" r="11" fill="currentColor" stroke="none" opacity=".16"/>
      <circle cx="90" cy="22" r="4" fill="var(--tint)"/>
    </g>`)}
    </g>`;

  cover('nlp').innerHTML = `<g fill="currentColor">
    ${lines(50,i => {
      const h = (1+.8*sin(i*.5))*(5+36*Math.abs(sin(i*1.8)));
      return `<rect x="${i*5}" y="${90-h}" width="3" height="${2*h}" rx="1.5"/>`;
    })}
    <g fill="none" stroke="currentColor" stroke-width="2">
      <path d="M265 90h70m-10-10 10 10-10 10"/>
    </g>
    ${lines(4,i => lines(4,j => `<rect x="${365+j*70}" y="${29+i*32}" width="60" height="21" rx="5" opacity="${.18+.8*Math.abs(cos(i*5+j*3.8))}"/>`))}
    </g>`;
  cover('monitor').innerHTML = `<g fill="currentColor">
    ${lines(30,i => {
      const h = 85 + 45*sin(i*.58) + 17*sin(i*2.7);
      return `<rect x="${i*21-9}" y="${180-h}" width="14" height="${h+10}" rx="4" opacity="${h>115?1:.38}"/>`;
    })}
    <path d="M0 65H600" stroke="currentColor" stroke-dasharray="6 6" stroke-width="2"/>
    </g>`;
})();
