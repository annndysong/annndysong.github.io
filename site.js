'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);

for (const button of all('[data-dialog]')) {
  button.setAttribute('aria-haspopup','dialog');
  button.onclick = () => document.getElementById(button.dataset.dialog).showModal();
}
for (const dialog of all('dialog')) {
  const close = document.createElement('button');
  close.className = 'close';
  close.setAttribute('aria-label','Close');
  close.innerHTML = '<svg><use href="#close"/></svg>';
  close.onclick = () => dialog.close();
  dialog.prepend(close);
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
}
for (const choice of all('[data-filter]')) {
  choice.onclick = () => {
    for (const filter of all('[data-filter]')) filter.setAttribute('aria-pressed', String(choice === filter));
    const topic = choice.dataset.filter;
    for (const card of all('[data-topics]')) {
      card.hidden = topic !== 'all' && !card.dataset.topics.split(' ').includes(topic);
    }
  };
}

const historyToggle = $('#toggle-history');
const jobs = all('#history details');
function updateToggle() {
  historyToggle.textContent = $('#history details:not([open])') ? 'Expand roles' : 'Collapse roles';
}
for (const job of jobs) job.addEventListener('toggle', updateToggle);
historyToggle.onclick = () => {
  const expand = !!$('#history details:not([open])');
  for (const job of jobs) job.open = expand;
  updateToggle();
};

const {sin,cos,PI,hypot} = Math;
const tau = 2*PI;
const canvas = $('#knot');
const ctx = canvas.getContext('2d');
let pitch = -.41, yaw = .46;
function unit([x,y,z]) {
  const n = hypot(x,y,z);
  return [x/n,y/n,z/n];
}
function centre(t) {
  return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.28*sin(3*t)];
}
// Surround the trefoil with a bundle of continuous threads.
const samples = 480, count = 105;
const bundle = Array.from({length:samples}, (_,i) => {
  const t = i*tau/samples;
  const p = centre(t), q = centre(t+.001);
  const [a,b,c] = unit(q.map((v,j)=>v-p[j]));
  const [x,y] = unit([-b,a,0]);
  return Array.from({length:count}, (_,j) => {
    const angle = j*tau/count + t*2;
    const r = .8 + .1*cos(t*3);
    const u = r*cos(angle), v = r*sin(angle);
    return [p[0]+u*x-v*y*c,p[1]+u*y+v*x*c,p[2]+v*(a*y-b*x)];
  });
});
function knot() {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0,0,w,h);
  const ca = cos(pitch),sa = sin(pitch),cb = cos(yaw),sb = sin(yaw);
  const cr = cos(-.39),sr = sin(-.39);
  let xmin=Infinity, xmax=-Infinity, ymin=Infinity, ymax=-Infinity;
  const rows = bundle.map(row=>row.map(([x,y,z])=>{
    const u=x*cb+z*sb, v=y*ca-(z*cb-x*sb)*sa;
    const X=u*cr-v*sr, Y=u*sr+v*cr;
    xmin=Math.min(xmin,X); xmax=Math.max(xmax,X);
    ymin=Math.min(ymin,Y); ymax=Math.max(ymax,Y);
    return [X,Y];
  }));
  const scale=Math.min(.97*w/(xmax-xmin),.962*h/(ymax-ymin));
  ctx.setTransform(scale,0,0,scale,w/2-scale*(xmin+xmax)/2,h*.49-scale*(ymin+ymax)/2);
  ctx.lineWidth = 1.5/scale;
  ctx.strokeStyle='rgba(28,55,255,.76)';
  for (let j=0;j<count;j++) {
    ctx.beginPath();
    for(const row of rows) ctx.lineTo(...row[j]);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.resetTransform();
}
let frame;
function rotate(dx,dy) {
  yaw+=dx; pitch+=dy;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(knot);
}
let last;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  last=[e.clientX,e.clientY];
};
canvas.onpointermove=e=>{
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  rotate((e.clientX-last[0])*.009,(last[1]-e.clientY)*.009);
  last=[e.clientX,e.clientY];
};
canvas.onkeydown=e=>{
  const delta={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]}[e.key];
  if (delta) {e.preventDefault();rotate(...delta);}
};
new ResizeObserver(()=>{
  canvas.width=Math.round(canvas.clientWidth*2);
  canvas.height=Math.round(canvas.clientHeight*2);
  knot();
}).observe(canvas);

for(let y=0;y<13;y++) for(let x=0;x<19;x++) {
  const stitch = document.createElement('i');
  const dx = Math.abs(x-9);
  if (y>=1 && y<=11 && dx <= [0,5,6,7,7,6,5,4,3,2,1,0][y] && (y>2 || dx>=3-y)) stitch.className='red';
  $('#stitches').append(stitch);
}

// Original illustrations, scaled to the same coordinates on all screens.
function surface(id) {
  const el = document.getElementById(id);
  el.width=1600; el.height=870;
  const c=el.getContext('2d');
  c.scale(2,2);
  return c;
}
function drawYarn() {
  const c=surface('yarn');
  // Layer a highlight and individual twisted fibres along each strand.
  function thread(path) {
    const curve=new Path2D(path);
    c.lineCap='round';
    c.save();
    c.shadowColor='#b33e2566';c.shadowBlur=15;c.shadowOffsetY=10;
    for(const [colour,width] of [['#c95c3c',10],['#fe8860',8],['#ffa77c',4]]) {
      c.strokeStyle=colour;c.lineWidth=width;
      c.stroke(curve); c.translate(0,-1);c.shadowColor='transparent';
    }
    c.setLineDash([1,4]); c.lineWidth=7;c.strokeStyle='#ffcfb674';c.stroke(curve);
    c.restore();
  }
  thread('M-5 335 C155 395 215 211 120 180 S68 317 277 269 S590 164 663 120 S710 -10 650 42 S750 190 817 144');
  thread('M-10 88 C170 16 175 349 386 287 S688 180 732 324 S624 433 670 358 Q720 284 822 352');
}
function drawSignal() {
  const c=surface('waves');
  const gradient=c.createLinearGradient(45,0,790,0);
  ['#6756ff','#80bcff','#cbbdff','#6673ff','#45eeff','#5358ff'].forEach((col,i)=>gradient.addColorStop(i/5,col));
  c.fillStyle='#9bafff55';
  for(let i=0;i<800;i+=22) for(let j=0;j<440;j+=22) c.fillRect(i,j,1.5,1.5);
  const peak=x=>Math.exp(-x*x);
  for(let line=0;line<105;line++) {
    const d=line/105;
    c.beginPath();
    for(let x=-5;x<=805;x+=2) {
      const a=peak((x-260+75*d)/83)*peak((d-.34)/.36);
      const b=peak((x-465-180*d)/117)*peak((d-.54)/.37);
      const h=155*a+255*b;
      const y=189+212*d+30*sin(x*.017+d*10)-h*(.94+.06*sin(x*.145+d*6))+9*sin(x*.035+d*7);
      c.lineTo(x,y);
    }
    c.strokeStyle=gradient;c.lineWidth=1.35;
    c.globalAlpha=.5+.48*sin(d*PI);
    c.stroke();
    c.lineTo(806,460);c.lineTo(-5,460);
    c.fillStyle='#070e3f';c.globalAlpha=.13;c.fill();
  }
}
function drawNetwork() {
  const c=surface('network');
  const colours=['#2c5cdb','#7bb9ff','#6556d8','#0c958b','#c5d8fe'];
  for(let row=0;row<13;row++) {
    const y=37+row*30;
    const end=80+(row*7%6)*55;
    const colour=colours[row%5];
    c.strokeStyle=colour;c.lineWidth=1.2;
    for(let t=-5;t<=5;t++) {
      c.beginPath();c.moveTo(-5,y+2*t);
      c.bezierCurveTo(322,y+2*t,410,end+4*t,635,end+4*t);
      c.globalAlpha=.58;c.stroke();
    }
    c.globalAlpha=1;c.fillStyle=colour;
    c.beginPath();c.arc(635,end,22,0,tau);c.fill();
    c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
    c.fillRect(681,end-7,86,5);c.fillRect(681,end+4,56,5);
  }
}
drawYarn();
drawSignal();
drawNetwork();

// Include the complete work history even if a reader has collapsed entries.
let previouslyClosed;
window.addEventListener('beforeprint', () => {
  previouslyClosed = [...all('details:not([open])')];
  for (const item of previouslyClosed) item.open=true;
});
window.addEventListener('afterprint', () => {
  for (const item of previouslyClosed) item.open=false;
});
