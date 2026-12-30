import {TIMING_CHOICES,riyadhLocalPresetEnd} from './campaign-timing-contract.mjs';
import {mountOfficialGiftTop10Draft} from './owner-gift-rank-top10-draft.mjs?v=20261230-official-top10-draft-a8da712391cc';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);
const fmt = value => BigInt(value ?? 0).toLocaleString('en-IN');
const riyadhInput = iso => new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(0,16);
const blankReward = () => ({ mode: 'percent', value: '10', days: '7', frame: '', entry: '' });
const field = (label, name, value, type='text', attrs='') =>
  `<label>${label}<input name="${name}" value="${escapeHtml(value)}" type="${type}" ${attrs}></label>`;
const select = (label, name, choices, value) => `<label>${label}<select name="${name}">${choices.map(([key, title]) =>
  `<option value="${escapeHtml(key)}" ${String(key) === String(value ?? '') ? 'selected' : ''}>${escapeHtml(title)}</option>`
).join('')}</select></label>`;

export async function showGiftRankEvents({ root, rpc, isCurrent, toast }) {
  const data = await rpc('owner_gift_rank_events_v1');
  if (!isCurrent()) return;
  const { events, gifts, props } = data;
  let busy = false;

  function renderEvents() {
    root.innerHTML = `<section class="hero"><h3>Gift ranking events</h3>
      <p>Choose gifts that count toward the score. Rank 1–3 rewards can include coins, a frame and a Room Entry.</p>
      <button type="button" data-new>New event</button>
      <button type="button" data-test>New Year 2027 test draft</button>
      </section><section class="card section"><h4>Events</h4><div data-event-list></div></section><div data-editor></div>`;
    const list = root.querySelector('[data-event-list]');
    for (const event of events) {
      const button = root.ownerDocument.createElement('button');
      button.type = 'button';
      button.textContent = event.title + ' · ' + (event.settled_at ? 'Settled' : event.review ? 'Review locked' : event.enabled ? 'On' : 'Off');
      button.onclick = () => renderEditor(event);
      list.append(button);
    }
    if (!events.length) list.textContent = 'No official gift ranking events yet. A separate future event must first be saved OFF using approved event terms; no Top10 proposal can be attached yet.';
    root.querySelector('[data-new]').onclick = () => renderEditor(null);
    root.querySelector('[data-test]').onclick = () => {
      const existing = events.find(event => event.title === 'New Year 2027 Gift Test');
      renderEditor(existing || null, !existing);
    };
  }

  function renderEditor(event, sample=false) {
    if (busy || !isCurrent()) return;
    const enabled = Boolean(event?.enabled);
    const ended = event && new Date(event.ends_at) <= new Date();
    const selected = new Set(event?.gift_ids || (sample ? gifts.filter(g => g.name.includes('2027')).slice(0,3).map(g => g.id) : []));
    const rewardRows = event?.rank_rewards || [blankReward(),blankReward(),blankReward()];
    const editor = root.querySelector('[data-editor]');
    editor.innerHTML = `<form class="card section">
      <h3>${event ? 'Edit event' : 'New event draft'}</h3>
      <p>Status <strong>${event?.settled_at ? 'Settled' : event?.review ? 'Results locked' : enabled ? 'On' : 'Off'}</strong></p>
      <fieldset data-settings ${enabled || event?.review || event?.settled_at ? 'disabled' : ''}>
        ${field('Event title','title',event?.title ?? (sample ? 'New Year 2027 Gift Test' : ''),'text','required maxlength="100"')}
        ${field('Starts (Riyadh time)','start',riyadhInput(event?.starts_at || new Date()),'datetime-local','required')}
        ${field('Ends (Riyadh time)','end',event ? riyadhInput(event.ends_at) : sample ? '2027-02-01T00:00' : '','datetime-local','required')}
        ${select('One-off duration (preview only)','duration_preset',TIMING_CHOICES,'custom')}
        ${field('Minimum qualifying score in coins','minimum',event?.qualifier_coins ?? '100000000','text','required inputmode="numeric" pattern="[0-9]+"')}
        <h4>Eligible gifts</h4><p data-selected></p>
        ${field('Search gifts','search','','search')}
        <div data-gifts style="max-height:16rem;overflow:auto"></div>
        ${rewardRows.map((r, i) => `<section data-rank class="card section"><h4>Rank ${i+1}</h4>
          ${select('Coin reward','mode',[['percent','Percent of eligible gift coins'],['fixed','Fixed coins']],r.mode)}
          ${field('Percent or fixed amount','value',r.value,'text','required inputmode="numeric" pattern="[0-9]+"')}
          ${select('Frame','frame',[['','No frame'], ...props.filter(p => p.kind==='frame').map(p=>[p.code,p.name])],r.frame)}
          ${select('Room Entry','entry',[['','No Room Entry'], ...props.filter(p => p.kind==='entry').map(p=>[p.code,p.name])],r.entry)}
          ${field('Prop duration in days (0 = permanent)','days',r.days,'text','required inputmode="numeric" pattern="[0-9]+"')}
          </section>`).join('')}
      </fieldset>
      ${field('Audit reason','reason',sample ? 'New Year 2027 ranking configuration test' : '','text','maxlength="250"')}
      <div class="actions">
        ${!enabled && !event?.review && !event?.settled_at ? '<button type="submit">Save draft</button>' : ''}
        ${event ? '<button type="button" data-action="preview">Preview ranking</button>' : ''}
        ${event && !event.review && !event.settled_at && (!ended || enabled) ? `<button type="button" data-action="${enabled?'off':'on'}">${enabled?'Switch Off':'Switch On'}</button>` : ''}
        ${ended && enabled && !event.review ? '<button type="button" data-action="freeze">Lock final results for review</button>' : ''}
        ${event?.review?.length && !event.settled_at ? '<button type="button" data-action="settle" disabled>Approve and issue rewards</button>' : ''}
      </div><div data-results aria-live="polite"></div></form>`;
    const form = editor.querySelector('form');
    const get = key => form.elements.namedItem(key).value;
    const results = form.querySelector('[data-results]');
    form.elements.namedItem('duration_preset').onchange=({target})=>{
      if(target.value==='custom')return;
      try{form.elements.namedItem('end').value=riyadhLocalPresetEnd(get('start'),target.value);results.textContent='Duration preview only. Save the draft to apply the dates.';}
      catch(e){results.textContent=e.message;target.value='custom';}
    };
    const giftList = form.querySelector('[data-gifts]');
    const giftCount = form.querySelector('[data-selected]');
    const validIds = new Set(gifts.map(g => g.id));
    const refreshCount = () => { giftCount.textContent = `${selected.size} selected` + ([...selected].some(id => !validIds.has(id)) ? ' · Includes archived gifts' : ''); };
    function renderGifts() {
      const query = get('search').trim().toLowerCase();
      const matching = gifts.filter(g => g.name.toLowerCase().includes(query));
      giftList.innerHTML = matching.map(g => `<label style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" data-gift value="${escapeHtml(g.id)}" ${selected.has(g.id) ? 'checked' : ''}>
        <span>${escapeHtml(g.name)} · ${fmt(g.price)} coins</span></label>`).join('') || 'No active gifts match.';
      if (!query) for (const id of selected) {
        if (validIds.has(id)) continue;
        giftList.insertAdjacentHTML('beforeend',`<label><input type="checkbox" data-gift value="${escapeHtml(id)}" checked>Archived gift · untick to remove</label>`);
      }
      refreshCount();
    }
    renderGifts();
    form.elements.namedItem('search').oninput = renderGifts;
    giftList.onchange = ({ target }) => {
      if (!target.matches('[data-gift]')) return;
      if (target.checked) selected.add(target.value);
      else selected.delete(target.value);
      refreshCount();
    };
    function config() {
      return {
        title:get('title'), start:get('start') ? get('start') + ':00+03:00' : null,
        end:get('end') ? get('end') + ':00+03:00' : null, minimum:get('minimum'), gifts:[...selected],
        rewards:[...form.querySelectorAll('[data-rank]')].map(section => Object.fromEntries(
          ['mode','value','frame','entry','days'].map(name => [name,section.querySelector(`[name="${name}"]`).value])
        )),
      };
    }
    async function act(action) {
      if (busy || !isCurrent()) return;
      if (action === 'on' && !globalThis.confirm('Switch this event On? Eligible scores use the entire configured date range.')) return;
      if (action === 'settle' && !globalThis.confirm('Issue the locked coins and props to the displayed winners?')) return;
      busy=true;
      const controls = [...form.querySelectorAll('button')].map(button => [button,button.disabled]);
      controls.forEach(([button]) => button.disabled=true);
      let reviewed=false;
      try {
        const response = await rpc('owner_save_gift_rank_event_v1',{
          p_id:event?.id ?? null, p_revision:event?.revision ?? null, p_action:action,
          p_config:action==='save' ? config() : null, p_reason:get('reason'),
        });
        if (!isCurrent()) return;
        if (action === 'preview') {
          const rows = response.rows;
          reviewed = Boolean(event?.review && rows.length);
          results.innerHTML = rows.length ? '<table><thead><tr><th>Rank</th><th>Player</th><th>Eligible coins</th><th>Reward coins</th><th>Props</th></tr></thead><tbody>'
            + rows.map(row => `<tr><td>${row.rank}</td><td>${escapeHtml(row.name)} · ${escapeHtml(row.public_id)}</td>
              <td>${fmt(row.score)}</td><td>${fmt(row.reward_coins)}</td><td>${escapeHtml([row.frame,row.entry].filter(Boolean).map(code=>props.find(p=>p.code===code)?.name || code).join(', '))}</td></tr>`).join('')
            + '</tbody></table>' : '<p>No qualifying senders in the configured period yet.</p>';
        } else {
          const index = events.findIndex(item => item.id === response.id);
          if (index === -1) events.unshift(response);
          else events[index] = response;
          busy=false;
          renderEvents();
          renderEditor(response);
          if (action==='freeze') root.querySelector('[data-editor] [data-action="preview"]').click();
          toast(action==='settle'?'Rewards issued':action==='save'?'Event draft saved':'Event updated');
        }
      } catch (error) {
        if (isCurrent()) results.textContent=error?.message || 'Could not complete the event action.';
      } finally {
        busy=false;
        for (const [button,wasDisabled] of controls) button.disabled=wasDisabled && !(reviewed && button.dataset.action==='settle');
      }
    }
    form.onsubmit = event => { event.preventDefault(); void act('save'); };
    for (const button of form.querySelectorAll('[data-action]')) button.onclick = () => void act(button.dataset.action);
    if(event){const host=root.ownerDocument.createElement('div');host.dataset.top10Draft='true';editor.append(host);
      const here=()=>isCurrent()&&host.isConnected&&editor.querySelector('[data-top10-draft]')===host;
      void mountOfficialGiftTop10Draft(host,{event,props,rpc,isCurrent:here}).catch(()=>{if(here())host.textContent='Future Top10 draft unavailable. Existing event untouched.';});
    } else {const msg=root.ownerDocument.createElement('p');msg.textContent='Top10 draft is separate. Save a future event OFF with explicitly approved base terms before starting its Top10 proposal.';editor.append(msg);}
  }
  renderEvents();
}
