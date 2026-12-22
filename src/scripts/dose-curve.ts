import { study } from '../lib/study';
import { setToolQuery } from '../lib/tool-url';
import { modelRoutes, pathFor, results, samples, concAt, vintage, hours, ceiling, reference } from '../lib/dose-model';

const slider = document.querySelector<HTMLInputElement>('#dose')!;
const probe = document.querySelector<HTMLInputElement>('#hour')!;
slider.disabled = probe.disabled = false;
slider.oninput = () => setToolQuery({dose:slider.valueAsNumber.toFixed(2)}, true);
probe.oninput = () => setToolQuery({hour:probe.valueAsNumber.toFixed(1)}, true);
const table = document.querySelector<HTMLTableElement>('#routes')!;
study(table, ['route','peak','time','peakHour','area'], vintage, (view, rows) => {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get('dose'));
  slider.value = String(raw >= 0.5 && raw <= 2 ? raw : 1);
  const dose = slider.valueAsNumber;
  const requested = Number(params.get('hour') || 3);
  probe.value = String(requested >= 0 && requested <= hours ? requested : 3);
  const hour = probe.valueAsNumber;
  if (hour === 3) delete probe.dataset.viewParam;
  else probe.dataset.viewParam = 'hour';
  slider.setAttribute('aria-valuetext', dose.toFixed(2) + ' times the model baseline');
  document.getElementById('dose-val')!.textContent = '×' + dose.toFixed(2);
  document.getElementById('hour-val')!.textContent = hour.toFixed(1) + ' h';
  const left = 100 * hour / hours + '%';
  document.getElementById('cursor')!.style.left = left;
  const readings = [hour.toFixed(1) + ' hours'];
  const profiles = rows.map(row => {
    const route = modelRoutes.find(r => r.key === row.dataset.route)!;
    const {peak,above,peakHour,area} = results(route, dose);
    row.cells[1].textContent = peak + '%';
    row.cells[2].textContent = above.toFixed(2) + ' h';
    row.cells[4].textContent = area.toFixed(1);
    row.hidden = (view.selected.length > 0 && !view.selected.includes(route.key)) || peak < view.min || peak > view.max;
    const path = document.getElementById('curve-' + route.key)!;
    const point = document.getElementById('point-' + route.key)!;
    const card = document.getElementById('read-' + route.key)!;
    path.style.display = row.hidden ? 'none' : '';
    point.hidden = card.hidden = row.hidden;
    const value = concAt(route,hour,dose);
    point.style.left = left;
    point.style.bottom = 100 * value / ceiling + '%';
    card.querySelector('strong')!.textContent = value.toFixed(1) + '%';
    if (!row.hidden) readings.push(route.name + ' ' + value.toFixed(1) + '%');
    path.setAttribute('d', pathFor(route,dose));
    return {row,route,peak,time:above,peakHour,area};
  });
  probe.setAttribute('aria-valuetext', readings.join(', '));
  const sort = view.sort;
  if (sort) profiles.sort((a,b) => (view.desc ? -1 : 1) *
    (sort === 'peak' || sort === 'time' || sort === 'peakHour' || sort === 'area'
      ? a[sort] - b[sort] : a.route.name.localeCompare(b.route.name,'en')));
  const csv = [['Simulated profile','Multiplier','Hours','Relative concentration (%)','Peak (%)','Hours above line','Model',
    'Peak hour','AUC 0–12 h (%·h)','Reference (%)','Selected hour']];
  const body = table.tBodies[0];
  if (profiles.some(({row},i) => row !== body.rows[i])) body.append(...profiles.map(p => p.row));
  for (const {row,route,peak,time,peakHour,area} of profiles) {
    if (!row.hidden) for (const [t,c] of samples(route,dose)) {
      csv.push([route.key,String(dose),String(t),c.toFixed(4),String(peak),time.toFixed(2),
        'https://melanocortin.com/dose-curve#dose-model-note',peakHour.toFixed(1),area.toFixed(1),String(reference),String(hour)]);
    }
  }
  return csv;
});
