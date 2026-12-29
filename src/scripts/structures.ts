export {};
type Point = [number, number, number, string, string?, number?];
type Model = { id: string; peptide: string; receptor: Point[]; ligand: Point[] };
const root = document.querySelector<HTMLElement>('[data-module="structures"]')!;
root.hidden = false;
for (const panel of root.querySelectorAll<HTMLElement>('.model')) {
  const select = panel.querySelector('select')!;
  const canvas = panel.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const status = panel.querySelector('small')!;
  const details = panel.querySelector('details')!;
  const list = panel.querySelector('ol')!;
  const [zoom, reset] = panel.querySelectorAll('button');
  let model: Model | undefined, selected: Point | undefined;
  let yaw = 0, pitch = 0, pocket = false;

  function draw() {
    ctx.clearRect(0, 0, 800, 800);
    if (!model) return;
    const { receptor, ligand } = model;
    const all = receptor.concat(ligand);
    const focus = pocket ? ligand.concat(receptor.filter(p => p[4])) : all;
    const mean = (i: 0|1|2) => focus.reduce((s,p) => s + p[i], 0) / focus.length;
    const x = mean(0), y = mean(1), z = mean(2);
    const radius = Math.max(...focus.map(p => Math.hypot(p[0]-x,p[1]-y,p[2]-z)));
    const scale = 365 / radius;
    const project = ([a,b,c]: Point) => {
      const u = (a-x)*Math.cos(yaw) + (c-z)*Math.sin(yaw);
      const v = (c-z)*Math.cos(yaw) - (a-x)*Math.sin(yaw);
      return {
        x:400 + u*scale, y:400 - ((b-y)*Math.cos(pitch) - v*Math.sin(pitch))*scale,
        depth:v*Math.cos(pitch) + (b-y)*Math.sin(pitch)
      };
    };
    const ink = getComputedStyle(panel).getPropertyValue('--accent-strong').trim();
    const highlight = getComputedStyle(panel).color;
    const marks: { z:number; paint:()=>void }[] = [];
    ctx.lineCap = 'round';
    for (const chain of [receptor, ligand]) {
      const peptide = chain === ligand;
      chain.forEach((p,i) => {
        const a = project(p), prev = chain[i-1];
        const color = peptide ? '#ce652a' : ink;
        const chosen = p === selected || (peptide && p[3] === selected?.[4]);
        if (prev && Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]) < 4.5) {
          const b = project(prev);
          marks.push({ z:(a.depth+b.depth)/2, paint() {
            ctx.globalAlpha = peptide ? 1 : pocket ? .18 : .57 + .35*a.depth/radius;
            ctx.strokeStyle = color;
            ctx.lineWidth = peptide ? 12 : 6;
            ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(a.x,a.y); ctx.stroke();
          }});
        }
        if (peptide || p[4]) marks.push({ z:chosen ? Infinity : a.depth, paint() {
          ctx.globalAlpha = 1;
          ctx.fillStyle = peptide ? color : '#9271db';
          ctx.beginPath(); ctx.arc(a.x,a.y,peptide ? 13 : 8,0,2*Math.PI); ctx.fill();
          if (chosen) {
            ctx.strokeStyle = highlight; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(a.x,a.y,20,0,2*Math.PI); ctx.stroke();
          }
        }});
      });
    }
    marks.sort((a,b) => a.z-b.z).forEach(m => m.paint());
  }

  function update() {
    zoom.setAttribute('aria-pressed', String(pocket));
    for (const button of list.querySelectorAll('button'))
      button.setAttribute('aria-pressed',String(button.dataset.key === selected?.[3]));
    draw();
  }
  reset.onclick = () => {
    yaw = pitch = 0; pocket = false; selected = undefined; update();
  };
  zoom.onclick = () => { pocket = !pocket; update(); };
  canvas.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    yaw += e.key === 'ArrowLeft' ? -.2 : e.key === 'ArrowRight' ? .2 : 0;
    pitch += e.key === 'ArrowUp' ? -.2 : e.key === 'ArrowDown' ? .2 : 0;
    draw();
  };
  let lastX = 0, lastY = 0;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX; lastY = e.clientY;
  };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw += (e.clientX-lastX)*.015; pitch += (e.clientY-lastY)*.015;
    lastX = e.clientX; lastY = e.clientY;
    draw();
  };
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);

  let revision = 0;
  async function load() {
    const request = ++revision;
    const id = select.value;
    model = undefined; reset.click();
    details.open = false; details.hidden = true;
    list.replaceChildren();
    status.textContent = 'Loading coordinates…';
    try {
      const response = await fetch('/structures-data/' + id + '.json');
      const data: Model = await response.json();
      if (request !== revision) return;
      if (data.id !== id) throw Error();
      model = data;
      const contacts = data.receptor.filter(p => p[4]).sort((a,b) => a[5]! - b[5]!);
      for (const point of contacts) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.key = point[3];
        button.textContent = point[3] + ' ↔ ' + point[4] + ' · ' + point[5]!.toFixed(1) + ' Å';
        button.onclick = () => {
          selected = selected === point ? undefined : point;
          pocket = true; update();
        };
        const item = document.createElement('li');
        item.append(button); list.append(item);
      }
      canvas.setAttribute('aria-label',select.selectedOptions[0].text + '. Rotate with arrow keys.');
      status.textContent = 'PDB ' + id + ' · peptide chain ' + data.peptide + ' · ' +
        data.ligand.length + ' modeled peptide residues · ' + contacts.length + ' receptor residues within 4 Å';
      details.hidden = false;
      update();
    } catch {
      if (request === revision) status.textContent = 'Coordinates unavailable. Use the RCSB link above for ' + id + '.';
    }
  }
  select.onchange = load;
  void load();
}
