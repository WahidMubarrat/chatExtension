const DEFAULTS = { enabled: true, style: 'whatsapp', mode: 'auto', timestamps: true, width: 78 };
const $ = id => document.getElementById(id);

function setSeg(group, value) {
  document.querySelectorAll(`.seg[data-group="${group}"] button`)
    .forEach(b => b.classList.toggle('active', b.dataset.value === value));
}
function render(s) {
  $('enabled').checked = s.enabled;
  $('timestamps').checked = s.timestamps;
  $('width').value = s.width;
  $('wval').textContent = s.width + '%';
  setSeg('style', s.style);
  setSeg('mode', s.mode);
  document.body.classList.toggle('off', !s.enabled);
}
const save = obj => chrome.storage.sync.set(obj);

chrome.storage.sync.get(DEFAULTS, s => render({ ...DEFAULTS, ...s }));

$('enabled').addEventListener('change', e => { save({ enabled: e.target.checked }); document.body.classList.toggle('off', !e.target.checked); });
$('timestamps').addEventListener('change', e => save({ timestamps: e.target.checked }));
$('width').addEventListener('input', e => { $('wval').textContent = e.target.value + '%'; save({ width: Number(e.target.value) }); });
document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
  const g = b.parentElement.dataset.group;
  setSeg(g, b.dataset.value);
  save({ [g]: b.dataset.value });
}));
