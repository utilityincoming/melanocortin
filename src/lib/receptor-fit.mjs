import { readFileSync } from 'node:fs';

// Global alignment on modeled residue names, indexed by reference position.
function match(ref, chain) {
  const score = Array.from({length:ref.length+1}, () => new Int32Array(chain.length+1));
  const same = (i,j) => ref[i-1][3].slice(0,3) === chain[j-1][3].slice(0,3) ? 3 : -1;
  for (let i=0; i<=ref.length; i++) score[i][0] = -3*i;
  for (let j=1; j<=chain.length; j++) score[0][j] = -3*j;
  for (let i=1; i<=ref.length; i++) for (let j=1; j<=chain.length; j++)
    score[i][j] = Math.max(score[i-1][j-1]+same(i,j), score[i-1][j]-3, score[i][j-1]-3);
  const map = [];
  let i=ref.length, j=chain.length;
  while (i && j) {
    if (score[i][j] === score[i-1][j-1]+same(i,j)) map[--i] = --j;
    else if (score[i][j] === score[i-1][j]-3) i--;
    else j--;
  }
  return map;
}

const axes = [0,1,2];
const center = points => axes.map(i => points.reduce((sum,p) => sum+p[i],0)/points.length);
const distance = (a,b) => Math.hypot(...axes.map(i=>a[i]-b[i]));

// Horn's unit quaternion fit. Shift the symmetric matrix by a row-sum
// bound so power iteration selects its largest algebraic eigenvalue.
function fit(points, target) {
  const from = center(points), to = center(target);
  const [[a,b,c],[d,e,f],[g,h,i]] = axes.map(u => axes.map(v =>
    points.reduce((sum,p,k) => sum+(p[u]-from[u])*(target[k][v]-to[v]),0)));
  const matrix = [
    [a+e+i,f-h,g-c,b-d],
    [f-h,a-e-i,b+d,g+c],
    [g-c,b+d,e-a-i,f+h],
    [b-d,g+c,f+h,i-a-e]
  ];
  const shift = Math.max(...matrix.map(row => row.reduce((s,n)=>s+Math.abs(n),0)));
  let q = [1,.1,.2,.3];
  for (let step=0; step<160; step++) {
    const next = matrix.map((row,r)=>row.reduce((sum,n,j)=>sum+n*q[j],shift*q[r]));
    const norm = Math.hypot(...next);
    q = next.map(n=>n/norm);
  }
  const [w,x,y,z] = q;
  const rotation = [
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  return rotation.map((row,r)=>[...row,row.reduce((s,n,j)=>s-n*from[j],to[r])]);
}

function align(models) {
  const ref = models.find(m=>m.id==='7PIU').receptor;
  const maps = models.map(m=>match(ref,m.receptor));
  const columns = ref.map((p,i)=>models.map((m,k)=>{
    const index = maps[k][i];
    if (![-2,-1,0,1,2].every(offset => maps[k][i+offset] === index+offset &&
      Number(m.receptor[index+offset][3].split(' ')[1]) === Number(m.receptor[index][3].split(' ')[1])+offset)) return null;
    const point = m.receptor[index];
    return point[3].slice(0,3) === p[3].slice(0,3) ? point : null;
  })).filter(row=>row.every(Boolean));
  const target = columns.map(row=>row[models.findIndex(m=>m.id==='7PIU')]);
  const transforms = models.map((m,k)=>fit(columns.map(row=>row[k]),target));
  const project = (p,k)=>transforms[k].map(([a,b,c,t])=>a*p[0]+b*p[1]+c*p[2]+t);
  const errors = columns.map((row,i)=>row.map((p,k)=>distance(project(p,k),target[i])));
  const rms = models.map((_,k)=>Math.sqrt(errors.reduce((s,row)=>s+row[k]**2,0)/columns.length));
  const pocket = columns.filter((row,i)=>row.some(p=>p[4]) && errors[i].every(n=>n<=3));
  return {columns, pocket, rms, transforms, project, errors};
}

export function receptorFit(ids) {
  const models = ids.map(id=>JSON.parse(readFileSync('public/structures-data/'+id+'.json','utf8')));
  const { columns, pocket, rms, transforms, project } = align(models);
  // The activation diagram uses the original ten-model fit. Check both
  // cohorts separately so the expanded explorer cannot shift that diagram.
  const expanded = ids.includes('8KIG');
  const expected = expanded ? { '6W25':2.84044, '8KIG':2.66964 } : { '6W25':2.98536 };
  const reference = ids.indexOf('7PIU');
  if (ids.includes('6W25') && (columns.length !== (expanded ? 67 : 69) ||
      pocket.length !== (expanded ? 6 : 5) ||
      !pocket.every(row=>row[ids.indexOf('6W25')][3] === row[reference][3])))
    throw Error('Review receptor alignment and pocket numbering');
  if (columns.length < 50 || !rms.every((n,k)=>{
    const pinned = expected[ids[k]];
    return Number.isFinite(n) && (pinned===undefined ? n<2 : Math.abs(n-pinned)<.001);
  }) || !pocket.length)
    throw Error('Review receptor correspondence and fit before publication');
  const frame = points => {
    const origin = center(points);
    return [...origin, Math.max(...points.map(p=>distance(p,origin)))];
  };
  const full = frame(models.flatMap((m,k)=>m.receptor.concat(m.ligand).map(p=>project(p,k))));
  const close = frame(models.flatMap((m,k)=>m.receptor.filter(p=>p[4]).concat(m.ligand).map(p=>project(p,k))));
  const rows = pocket.map(row=>row.map((p,k)=>{
    if (p[4] && (!models[k].ligand.some(q=>q[3]===p[4]) || !(p[5]>0 && p[5]<=4)))
      throw Error('Invalid nearest peptide contact in '+ids[k]);
    return {label:p[3], partner:p[4], distance:p[5]};
  }));
  const byId = Object.fromEntries(ids.map((id,k)=>[id,{
    matrix:transforms[k], labels:rows.map(row=>row[k].label)
  }]));
  return { count:columns.length, rms, rows, view:{full,close,byId} };
}

// The two Ala244 positions define the horizontal axis. The orthogonal
// component toward His264 defines up, without scaling either structure.
export function activationView(byId, inactive, active, tail) {
  const transform = (id, points) => points.map(p=>byId[id].matrix.map(([a,b,c,t])=>a*p[0]+b*p[1]+c*p[2]+t));
  const helix = model => {
    const start = model.receptor.findIndex(p=>p[3]==='ALA 244');
    const segment = model.receptor.slice(start,start+21);
    if (start<0 || segment[14]?.[3]!=='TRP 258' || segment[20]?.[3]!=='HIS 264')
      throw Error('Review MC4R helix landmarks');
    return transform(model.id,segment);
  };
  const off = helix(inactive), on = helix(active), gs = transform(active.id,tail);
  const diff = (a,b)=>a.map((n,i)=>n-b[i]);
  const dot = (a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
  const unit = a=>a.map(n=>n/Math.hypot(...a));
  const x = unit(diff(on[0],off[0]));
  const axis = diff(on[20],on[0]);
  const y = unit(diff(axis,x.map(n=>n*dot(axis,x))));
  const project = p=>[dot(diff(p,off[0]),x),dot(diff(p,off[0]),y)];
  const separation = Math.hypot(...diff(on[0],off[0]));
  if (!Number.isFinite(separation) || Math.abs(separation-11.1)>.1 ||
      tail.length!==15 || tail.some((p,i)=>Number(p[3].split(' ')[1])!==380+i))
    throw Error('Review MC4R activation projection');
  return { separation, lines:[off,on,gs].map(group=>group.map(project)) };
}

// Place an unliganded receptor in the existing viewer frame without
// recalculating the peptide alignment or using the peptide to fit the pair.
export function occupancyFit(view, id, partner) {
  const read = code => JSON.parse(readFileSync('public/structures-data/'+code+'.json','utf8'));
  const apo = read(id), bound = read(partner);
  const reference = view.byId[partner];
  const project = (p,matrix) => matrix.map(([a,b,c,t])=>a*p[0]+b*p[1]+c*p[2]+t);
  const targets = new Map(bound.receptor.map(p=>[p[3],project(p,reference.matrix)]));
  const shared = apo.receptor.filter(p=>targets.has(p[3]));
  const labels = reference.labels;
  if (shared.length<200 || new Set(shared.map(p=>p[3])).size!==shared.length ||
      targets.size!==bound.receptor.length || !labels.every(label=>shared.some(p=>p[3]===label)))
    throw Error('Review matched receptor positions for '+id);
  const matrix = fit(shared,shared.map(p=>targets.get(p[3])));
  const gaps = new Map(shared.map(p=>[p[3],distance(project(p,matrix),targets.get(p[3]))]));
  const rms = Math.sqrt([...gaps.values()].reduce((s,d)=>s+d*d,0)/shared.length);
  if (!Number.isFinite(rms) || rms>2 || apo.receptor.some(p=>distance(project(p,matrix),view.full)>view.full[3]))
    throw Error('Review unliganded fit for '+id);
  return { count:shared.length, rms, transform:{matrix,labels,partner,
    gaps:labels.map(label=>gaps.get(label).toFixed(1))} };
}
