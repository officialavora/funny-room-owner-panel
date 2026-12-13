export function validMp3State(value) {
  return Boolean(value && value.environment === 'staging' &&
    typeof value.panel_enabled === 'boolean' && typeof value.server_ready === 'boolean' &&
    Number.isSafeInteger(value.revision) && value.revision >= 1);
}

export function createPrivateMp3Control({rpc, isCurrent, now = Date.now}) {
  let snapshot = null, checkedAt = null, busy = false;
  const fresh = () => snapshot && checkedAt !== null && now() >= checkedAt && now() - checkedAt <= 30000;
  const model = () => ({snapshot, busy, canEnable: Boolean(!busy && isCurrent() && fresh() &&
    !snapshot.panel_enabled && snapshot.server_ready), canDisable: Boolean(!busy && isCurrent() &&
    fresh() && snapshot.panel_enabled)});
  async function load() {
    if (busy || !isCurrent()) return false;
    busy = true; snapshot = null; checkedAt = null;
    try {
      const value = await rpc('owner_stage_mp3_status_v1', {});
      if (!isCurrent() || !validMp3State(value)) return false;
      snapshot = Object.freeze({...value}); checkedAt = now(); return true;
    } catch { return false; } finally { busy = false; }
  }
  async function setEnabled(enabled) {
    const prior = snapshot, state = model();
    if (typeof enabled !== 'boolean' || !(enabled ? state.canEnable : state.canDisable)) return false;
    busy = true; snapshot = null; checkedAt = null;
    try {
      const value = await rpc('owner_set_stage_mp3_mode_v1', {
        p_enabled: enabled, p_expected_revision: prior.revision
      });
      if (!isCurrent() || !validMp3State(value) || value.panel_enabled !== enabled ||
          value.revision !== prior.revision + 1) return false;
      snapshot = Object.freeze({...value}); checkedAt = now(); return true;
    } catch { return false; } finally { busy = false; }
  }
  return {load, setEnabled, model};
}

export async function showPrivateMp3Page({root, rpc, isCurrent, environment, toast = () => {},
  confirmChange = text => globalThis.confirm?.(text) === true}) {
  if (environment !== 'staging' || !isCurrent()) throw Error('Staging Founder access required');
  const control = createPrivateMp3Control({rpc, isCurrent});
  const el = (tag, text) => { const node = root.ownerDocument.createElement(tag); node.textContent = text; return node; };
  const page = el('section', ''); page.className = 'card';
  const status = el('p', 'Checking private room music…'); status.setAttribute('role', 'status');
  const readiness = el('p', '');
  const toggle = el('button', 'Turn shared MP3 ON'); toggle.type = 'button'; toggle.className = 'btn';
  toggle.setAttribute('role', 'switch'); toggle.disabled = true;
  const refresh = el('button', 'Refresh'); refresh.type = 'button'; refresh.className = 'btn';
  page.append(el('h3', 'Private shared room MP3'), status, readiness, toggle, refresh);
  root.replaceChildren(page);
  const current = () => isCurrent() && root.contains(page);
  function render(message) {
    if (!current()) return;
    const m = control.model(), s = m.snapshot;
    refresh.disabled = m.busy;
    toggle.disabled = !s || !(s.panel_enabled ? m.canDisable : m.canEnable);
    toggle.textContent = s?.panel_enabled ? 'Turn shared MP3 OFF' : 'Turn shared MP3 ON';
    if (s) toggle.setAttribute('aria-checked', String(s.panel_enabled));
    else toggle.removeAttribute('aria-checked');
    status.textContent = message || (s ? 'Shared MP3: ' + (s.panel_enabled ? 'ON' : 'OFF') : 'Status could not be verified. Refresh before changing anything.');
    readiness.textContent = s ? (s.server_ready ? 'Private stream readiness is verified by the server.' : 'Private stream verification is pending. The server keeps activation unavailable.') : '';
  }
  async function reload() { const request = control.load(); render('Checking private room music…'); await request; render(); }
  refresh.onclick = () => { if (current()) void reload(); };
  toggle.onclick = async () => {
    if (!current() || toggle.disabled) return;
    const enabled = !control.model().snapshot.panel_enabled;
    if (confirmChange('Turn shared room MP3 ' + (enabled ? 'ON' : 'OFF') + ' in Staging?') !== true || !current()) return;
    const request = control.setEnabled(enabled); render('Checking saved MP3 setting…');
    const ok = await request;
    if (!current()) return;
    render(ok ? undefined : 'Save outcome is unverified. Refresh before retrying.');
    if (ok) toast('Shared MP3 ' + (enabled ? 'ON' : 'OFF') + ' confirmed.');
  };
  await reload();
}
