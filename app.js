(() => {
  'use strict';
  const data = window.LAB_DATA, runs = data.runs;
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Number(n).toLocaleString('en-US', {maximumFractionDigits:4});
  const duration = seconds => { const s = Math.round(seconds); return `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`; };
  const get = id => runs.find(r => r.id === id);
  let family = 'all', harness = 'all', sort = null, direction = -1, selected = 'E07', mode = 'original';
  const label = r => `${r.id} · ${r.family} + ${r.harness}${r.id === 'E07' ? ' · 官方 API' : ''}`;
  function renderTable() {
    let rows = runs.filter(r => (family === 'all' || r.family === family) && (harness === 'all' || r.harness === harness));
    if (sort) rows.sort((a,b) => (a[sort] - b[sort]) * direction);
    if (!rows.some(r => r.id === selected)) selected = rows[0]?.id;
    $('experiment-rows').innerHTML = rows.map(r => `<tr class="${r.id === selected ? 'is-selected' : ''} ${r.id === 'E07' ? 'is-best' : ''}"><td class="model-cell"><span class="run-id">${r.id} / ${r.recordLabel}</span><span class="model-title"><i class="model-dot ${r.family === 'DeepSeek' ? 'deepseek-dot' : 'astra-dot'}"></i>${esc(r.model)}</span></td><td>${esc(r.harness)} <span class="cell-subtitle">${esc(r.version)} · ${esc(r.api)}</span></td><td class="number score-cell"><b>${num(r.score)}</b><span class="score-track"><i style="width:${r.score}%"></i></span></td><td class="number">${num(r.rubric)}</td><td class="number">${num(r.visual)}</td><td class="number" title="${esc(r.timing)}">${duration(r.generation)}${r.id === 'E06' ? '<span class="cell-subtitle">有效耗时估算</span>' : ''}</td><td class="number">${r.tools}</td><td><button class="table-arrow" data-detail="${r.id}" aria-label="查看 ${r.id} 实验详情" aria-pressed="${r.id === selected}">↗</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty-state">没有符合条件的实验。请调整筛选。</td></tr>';
    $('result-count').textContent = `显示 ${rows.length} / ${runs.length} 组实验`;
    document.querySelectorAll('[data-sort]').forEach(b => {
      b.closest('th').setAttribute('aria-sort', b.dataset.sort === sort ? (direction === 1 ? 'ascending' : 'descending') : 'none');
      b.querySelector('span').textContent = b.dataset.sort === sort ? (direction === 1 ? '↑' : '↓') : '↕';
    });
    renderDetail();
  }
  function renderDetail() {
    const r = get(selected);
    if (!r) { $('run-detail').hidden = true; return; }
    $('run-detail').hidden = false;
    $('run-detail').innerHTML = `<button class="detail-thumb" data-open-image="${r.id}" data-mode="original" aria-label="放大 ${r.id} 提交图"><img src="${r.image}" alt="${esc(label(r))} 生成图"></button><div><div class="detail-head"><h3>${r.id} · ${esc(r.model)} <span class="detail-tag">${esc(r.recordLabel)}</span></h3><a class="text-link" href="${r.source}" target="_blank" rel="noreferrer">原记录 ↗</a></div><div class="detail-facts"><span>生成 ${duration(r.generation)}</span><span>评测 ${duration(r.evaluation)}</span><span>${r.tools} 次工具调用</span><span>评测设备：${esc(r.evaluationDevice)}</span></div><ul class="detail-notes">${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`;
  }
  $('family-filter').addEventListener('click', e => {
    const b = e.target.closest('[data-family]'); if (!b) return;
    family = b.dataset.family;
    document.querySelectorAll('[data-family]').forEach(x => {x.classList.toggle('selected', x === b); x.setAttribute('aria-pressed', x === b);});
    renderTable();
  });
  $('harness-filter').addEventListener('change', e => {harness = e.target.value; renderTable();});
  $('filter-reset').addEventListener('click', () => {harness = 'all'; $('harness-filter').value = 'all'; sort = null; document.querySelector('[data-family="all"]').click();});
  document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => {const key = b.dataset.sort; direction = sort === key ? -direction : (key === 'generation' || key === 'tools' ? 1 : -1); sort = key; renderTable();}));
  $('experiment-rows').addEventListener('click', e => {const b = e.target.closest('[data-detail]'); if (b) {selected = b.dataset.detail; renderTable();}});
  for (const side of ['left', 'right']) {
    $(`compare-${side}`).innerHTML = runs.map(r => `<option value="${r.id}">${esc(label(r))}</option>`).join('');
    $(`compare-${side}`).value = side === 'left' ? 'E02' : 'E07';
    $(`compare-${side}`).addEventListener('change', renderComparison);
  }
  function media(r, requestedMode) {
    const high = requestedMode === 'highres' && !!r.highresImage;
    return {image:high ? r.highresImage : r.image, download:high ? r.highresDownload : r.download, size:high ? r.highresSize : r.size, title:high ? '高清展示图' : '评测提交图', note:requestedMode === 'highres' && !high ? '无另行高清重渲染，显示提交图' : high && r.id === 'E07' ? '8K JPEG · 由 16-bit PNG 转换' : high ? '后续重渲染 · 未重算评分' : '原始 PNG · 网页预览为压缩副本'};
  }
  function renderComparison() {
    for (const side of ['left', 'right']) {
      const r = get($(`compare-${side}`).value), m = media(r, mode);
      $(`compare-${side}-content`).innerHTML = `<button class="compare-picture" data-open-image="${r.id}" data-mode="${mode}" aria-label="放大 ${r.id} ${m.title}"><img src="${m.image}" alt="${esc(label(r))} ${m.title}" loading="lazy"><span>查看大图 ↗</span></button><div class="compare-footer"><div><strong>${num(r.score)}</strong><span>总分 / 100</span></div><div class="compare-meta"><span>${m.size.join(' × ')} · ${m.title}</span><small>${esc(m.note)}</small></div></div>`;
    }
    $('image-mode-note').textContent = mode === 'original' ? '评测提交图为生成阶段原始交付。网页预览使用压缩副本；点击放大或下载可查看原始 PNG。不同画幅完整呈现，未裁切。' : '高清图为后续重渲染，仅供展示，未重算评分。E07 提供 8K JPEG（由 16-bit PNG 转换）；E06 没有另行高清图，将显示原始提交。';
  }
  $('image-mode').addEventListener('click', e => {const b=e.target.closest('[data-mode]'); if (!b) return; mode=b.dataset.mode; document.querySelectorAll('#image-mode button').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b);}); renderComparison();});
  $('compare-official').addEventListener('click', () => { $('compare-left').value='E02'; $('compare-right').value='E07'; document.querySelector('#image-mode [data-mode="original"]').click(); });
  function openImage(title, subtitle, path) {
    $('image-title').textContent=title; $('image-subtitle').textContent=subtitle;
    $('full-image').src=path; $('full-image').alt=title;
    $('image-download').href=path; $('image-download').download=path.split('/').pop();
    $('image-stage').classList.remove('zoomed'); $('zoom-toggle').textContent='原尺寸'; $('zoom-toggle').setAttribute('aria-pressed','false');
    $('image-dialog').showModal();
  }
  document.addEventListener('click', e => {const b=e.target.closest('[data-open-image]'); if (!b) return; const r=get(b.dataset.openImage),m=media(r,b.dataset.mode || 'original'); openImage(`${label(r)} / ${m.title}`,`${m.size.join(' × ')} · ${m.note}`,m.download);});
  $('reference-open').addEventListener('click', () => openImage('bw_0006 / 原始参考图', data.referenceSize.join(' × ') + ' · 共同输入', 'downloads/reference.png'));
  $('zoom-toggle').addEventListener('click', () => {const zoomed=$('image-stage').classList.toggle('zoomed'); $('zoom-toggle').textContent=zoomed ? '适应窗口' : '原尺寸'; $('zoom-toggle').setAttribute('aria-pressed',zoomed);});
  $('image-close').addEventListener('click', () => $('image-dialog').close());
  $('task-prompt').textContent=data.prompt;
  for (const id of ['task-open','prompt-open']) $(id).addEventListener('click', () => $('task-dialog').showModal());
  $('task-close').addEventListener('click', () => $('task-dialog').close());
  for (const id of ['image-dialog','task-dialog']) $(id).addEventListener('click', e => {if(e.target === e.currentTarget) {const b=e.currentTarget.getBoundingClientRect(); if(e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) e.currentTarget.close();}});
  const maxTime = Math.max(...runs.map(r=>r.generation+r.evaluation));
  $('timing-chart').innerHTML=runs.map(r=>`<div class="time-row ${r.id === 'E07' ? 'official' : ''}"><div class="time-label"><small>${r.id}</small><span>${r.family} · ${r.harness}${r.id==='E07'?' / 官方':''}</span></div><div class="time-track" role="img" aria-label="${esc(label(r))}：生成 ${duration(r.generation)}，评测 ${duration(r.evaluation)}"><span class="time-segment generation" style="width:${r.generation/maxTime*100}%" title="生成 ${duration(r.generation)}"></span><span class="time-segment evaluation" style="width:${r.evaluation/maxTime*100}%" title="评测 ${duration(r.evaluation)}"></span></div><div class="time-value"><b>${duration(r.generation)}</b><small>评测 ${duration(r.evaluation)}</small></div></div>`).join('');
  const tableNames=['首次实验分阶段耗时','首次实验分数','评分定义','DeepSeek / Claude 与 DSH','Astra / Claude 对照','Astra / Codex 对照','Astra / DSH 对照','DeepSeek / Codex 续跑','官方 API 对照'];
  data.sourceTables.forEach((t,i)=>{const detail=document.createElement('details');detail.className='source-table';const summary=document.createElement('summary');summary.textContent=`${String(i+1).padStart(2,'0')} · ${tableNames[i]} · ${t.range}`;const pre=document.createElement('pre');pre.textContent=t.csv;detail.append(summary,pre);$('source-tables').append(detail);});
  const observer=new IntersectionObserver(entries=>{for(const entry of entries) if(entry.isIntersecting) document.querySelectorAll('.sidebar nav a').forEach(a=>a.classList.toggle('active',a.hash===`#${entry.target.id}`));},{rootMargin:'-15% 0px -65% 0px'});
  document.querySelectorAll('.section-anchor').forEach(section=>observer.observe(section));
  renderTable();renderComparison();
})();
