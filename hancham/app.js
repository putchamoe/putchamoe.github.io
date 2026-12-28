// 한참이 어떤 앱인지 만져 보는 데모 창. 앱의 코드가 아니다 — 마크다운과 JSON 은 브라우저용 공개 라이브러리로 그리고,
// 한글 · 오피스 예시는 앱에서 연 모습을 그림으로 보여 준다.
import { T, LANG } from './strings.js'
import { renderMarkdown, renderDiagrams, clearDiagramCache } from './demo/render.js'
import { renderData } from './demo/data.js'
const BASE = new URL('.', import.meta.url)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const still = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 760px)')

export const SAMPLES = [
  { id: 'talk', name: T('겨울밤-북토크.md'), file: 'talk.md', label: T('마크다운') },
  { id: 'form', name: '참가신청서.hwpx', pages: 1, label: T('한글') },
  { id: 'letter', name: T('초대-안내문.docx'), pages: 1, label: T('워드') },
  { id: 'cost', name: T('비용-정산.xlsx'), pages: 1, label: T('엑셀') },
  { id: 'slides', name: T('발표자료.pptx'), pages: 4, label: T('파워포인트') },
  { id: 'people', name: T('참가자.json'), file: 'people.json', label: 'JSON' },
  { id: 'poster', name: T('포스터.html'), file: 'poster.txt', label: 'HTML' },
]
const KIND = { md: 'markdown', markdown: 'markdown', mdown: 'markdown', txt: 'text', json: 'json', xml: 'xml', yaml: 'yaml', yml: 'yaml', hwp: 'hwp', hwpx: 'hwp',
  docx: 'docx', docm: 'docx', xlsx: 'xlsx', xlsm: 'xlsx', pptx: 'pptx', pptm: 'pptx', html: 'html', htm: 'html', xhtml: 'html', pdf: 'pdf', doc: 'old', xls: 'old', ppt: 'old' }
const kindOf = (name) => KIND[name.split('.').pop().toLowerCase()] ?? 'unknown'
const isWords = (kind) => ['markdown', 'text', 'json', 'xml', 'yaml'].includes(kind)
const ICON = { markdown: 'M2 4h16v12H2zM5 13V7l2.5 3L10 7v6M14 7v5m-2-2 2 2 2-2', hwp: 'M5 2h7l4 4v12H5zM12 2v4h4M8 10h5M8 13h5', docx: 'M5 2h7l4 4v12H5zM12 2v4h4M7.5 10l1.3 5 1.7-4 1.7 4 1.3-5', xlsx: 'M3 4h14v12H3zM3 8h14M3 12h14M8 4v12', pptx: 'M4 3h10v9H4zM7 15h10V6', json: 'M8 3C5 3 7 9 3.5 10 7 11 5 17 8 17M12 3c3 0 1 6 4.5 7-3.5 1-1.5 7-4.5 7', html: 'M7 6l-4 4 4 4M13 6l4 4-4 4M11 4 9 16', text: 'M5 2h10v16H5zM8 7h4M8 10h4' }
const glyph = (kind) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[kind] ?? ICON[['xml', 'yaml'].includes(kind) ? 'json' : 'text']}"/></svg>`

// ── 편집기의 색 ───────────────────────────────────────────────────────
const inline = (s) => s.split(/(`[^`]*`)/).map((p, i) => i % 2 ? `<i class="c">${p}</i>` : p
  .replace(/(\*\*)(?=\S)(.+?)(\*\*)/g, '<i class="k">$1</i><b>$2</b><i class="k">$3</i>')
  .replace(/~~(.+?)~~/g, '<i class="k">~~</i><s>$1</s><i class="k">~~</i>')
  .replace(/(!?\[)([^\]]*)(\]\()([^)\s]*)(\))/g, '<i class="l">$1$2$3$4$5</i>')).join('')
function paintSource(text, kind) {
  let fence = false, front = false, math = false
  return text.split('\n').map((raw, i) => {
    const e = esc(raw); let h
    if (kind !== 'markdown') h = kind === 'json' ? raw.split(/("(?:[^"\\]|\\.)*"(?:\s*:)?)/).map((p, n) => n % 2 ? `<i class="${p.endsWith(':') ? 'n' : 'c'}">${esc(p)}</i>` : esc(p)).join('') : e
    else if (!i && raw === '---') { front = true; h = `<i class="k">${e}</i>` }
    else if (front) { if (raw === '---') front = false; h = `<i class="k">${e}</i>` }
    else if (/^\s*(```|~~~)/.test(raw)) { fence = !fence; h = `<i class="k">${e}</i>` }
    else if (fence) h = `<i class="c">${e}</i>`
    else if (raw.trim() === '$$') { math = !math; h = `<i class="n">${e}</i>` }
    else if (math) h = `<i class="n">${e}</i>`
    else if (/^#{1,6} /.test(raw)) { const n = raw.indexOf(' '); h = `<i class="k">${e.slice(0, n)}</i><b class="h">${inline(e.slice(n))}</b>` }
    else if (/^&gt;/.test(e)) h = `<i class="k">&gt;</i><i class="q">${inline(e.slice(4))}</i>`
    else { const m = /^\s*([-*+] \[[ xX]\] |[-*+] |\d+\. )/.exec(e); h = m ? `<i class="k">${m[0]}</i>${inline(e.slice(m[0].length))}` : inline(e).replace(/^\||\|/g, '<i class="k">|</i>') }
    return `<span class="ln">${h || ' '}</span>`
  }).join('')
}

export function openApp(root) {
  const R = Object.fromEntries($$('[data-r]', root).map((n) => [n.dataset.r, n]))
  const tabs = []
  let serial = 0
  const s = { now: null, mode: 'view', toc: false, width: 'medium', body: 'serif', head: 'serif', theme: 'light', turn: 0 }
  const tab = () => tabs.find((t) => t.id === s.now)

  // ── 종이 ──
  const heads = () => $$('h1, h2, h3, h4', R.article)
  async function paint(t, fresh) {
    const top = R.paper.scrollTop
    if (t.kind === 'markdown') { await renderMarkdown(t.text, R.article, { base: BASE.href, theme: s.theme, idPrefix: 'hn-' }); renderDiagrams(R.article, s.theme) }
    else if (t.kind === 'json') R.article.innerHTML = renderData(t.text, 'source')
    else R.article.replaceChildren(el('pre', {}, el('code', { textContent: t.text })))
    R.paper.scrollTop = fresh ? 0 : top
  }
  R.article.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return
    e.preventDefault(); const href = a.getAttribute('href') ?? ''
    if (/^https?:/.test(href)) return void window.open(href, '_blank', 'noopener')
    if (href.startsWith('#')) return heads().find((h) => h.id === 'hn-' + decodeURIComponent(href.slice(1)))?.scrollIntoView({ block: 'start' })
    const it = SAMPLES.find((x) => x.name === decodeURIComponent(href).replace(/^.*\//, ''))
    it ? openSample(it) : say(T('여기서는 열 수 없는 문서예요'), T('앱에서는 옆에 있는 문서가 새 탭으로 열립니다.'))
  })
  const ratio = (n) => n.scrollTop / Math.max(1, n.scrollHeight - n.clientHeight), roll = (n, r) => { n.scrollTop = r * (n.scrollHeight - n.clientHeight) }
  R.paper.addEventListener('scroll', () => { if (s.mode === 'split' && performance.now() - (s.wrote ?? 0) > 400) { s.pulled = performance.now(); roll(R.edit, ratio(R.paper)) } }, { passive: true })

  // ── 알림 카드 ──
  let quiet = 0
  function say(title, body = '', how) {
    clearTimeout(quiet); R.note.replaceChildren(el('b', { textContent: title }), el('span', { textContent: body })); R.note.hidden = false
    if (how !== 'stay') quiet = setTimeout(() => { R.note.hidden = true }, 4500)
  }
  function shown() { R.wait.hidden = true; root.dataset.busy = '' }

  // ── 탭 ──
  function drawTabs() {
    $$('.tab', R.tabs).forEach((n) => n.remove())
    for (const t of tabs) {
      const b = el('div', { className: 'tab' }); b.dataset.id = t.id; b.toggleAttribute('data-on', t.id === s.now)
      const pick = el('button', { type: 'button', className: 'tab-name', onclick: () => go(t.id) }); pick.innerHTML = glyph(t.kind) + `<span>${esc(t.name)}</span>`; pick.setAttribute('role', 'tab'); pick.setAttribute('aria-selected', t.id === s.now)
      if (t.text !== undefined && t.text !== t.first) pick.append(el('em', { title: T('고친 문서') }))
      b.append(pick)
      if (tabs.length > 1) b.append(el('button', { type: 'button', className: 'tab-x', ariaLabel: t.name + ' ' + T('닫기'), textContent: '×', onclick: () => close(t.id) }))
      R.tabs.append(b)
    }
    R.count.textContent = tabs.length; R.count.hidden = tabs.length < 2
  }
  function seeTab() { const b = $('.tab[data-on]', R.tabs); if (b && (b.offsetLeft < R.tabs.scrollLeft || b.offsetLeft + b.offsetWidth > R.tabs.scrollLeft + R.tabs.clientWidth)) R.tabs.scrollLeft = b.offsetLeft - 24 }

  // ── 문서 열기 ──
  function go(id) { if (id === s.now && !tab()?.bad) return; s.now = id; s.mode = 'view'; draw(true) }
  function close(id) { const i = tabs.findIndex((t) => t.id === id); tabs.splice(i, 1); if (s.now === id) { s.now = tabs[Math.max(0, i - 1)].id; s.mode = 'view'; draw(true) } else { drawTabs(); seeTab() } }
  async function openSample(it) {
    if (!tabs.some((t) => t.id === it.id)) {
      const t = { id: it.id, name: it.name, kind: kindOf(it.name) }
      if (it.pages) { t.pages = Array.from({ length: it.pages }, (_, i) => new URL(`pages/${it.id === 'form' ? 'ko' : LANG}/${it.id}-${i + 1}.png`, BASE).href); if (!tabs.some((x) => x.id === t.id)) tabs.push(t); return go(it.id) }
      const got = await fetch(new URL('files/' + (LANG === 'ko' ? '' : LANG + '/') + it.file, BASE)).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer() }).catch(() => null)
      if (!got) return say(T('예시 문서를 받지 못했어요'), T('인터넷 연결을 확인하고 다시 눌러 주세요.'))
      add(t, got)
    }
    go(it.id)
  }
  function add(t, bytes) { t.text = t.first = new TextDecoder().decode(bytes); if (!tabs.some((x) => x.id === t.id)) tabs.push(t) }
  async function openFile(file) {
    const kind = kindOf(file.name)
    if (kind === 'old') return say(T('옛 형식은 열지 않아요'), T('.doc · .xls · .ppt 대신 .docx · .xlsx · .pptx 를 열어 주세요.'))
    if (['pdf', 'hwp', 'docx', 'xlsx', 'pptx'].includes(kind)) return say(T('이 형식은 앱에서 열어 보세요'), T('이 페이지의 데모는 마크다운 · 텍스트 · JSON · HTML만 엽니다.'))
    if (kind === 'unknown') return say(T('한참이 여는 형식이 아니에요'), file.name)
    const t = { id: 'mine' + ++serial, name: file.name, kind, mine: true }
    add(t, await file.arrayBuffer()); go(t.id)
  }

  async function draw(fresh) {
    const t = tab(), turn = ++s.turn, words = isWords(t.kind)
    if (t.kind === 'text' && fresh) s.mode = 'edit'
    if (small.matches && s.mode === 'split') s.mode = 'edit'
    root.dataset.mode = s.mode; root.dataset.theme = s.theme
    const doing = s.mode === 'view' ? '보는 중' : '고치는 중', [head, tail] = T(`한참 [|] ${doing}`).split('|')
    R.title.innerHTML = `<span>${head}</span><b>${esc(t.name)}</b><span>${tail}</span>`; R.state.textContent = T('한참 ' + doing)
    R.pen.setAttribute('aria-pressed', s.mode !== 'view'); R.toc.setAttribute('aria-pressed', s.toc)
    R.width.disabled = R.type.disabled = !words; R.toc.disabled = ['html', 'xlsx'].includes(t.kind)
    R.pen.innerHTML = words ? '<svg viewBox="0 0 20 20"><path d="M3 17l1-4L14 3l3 3L7 16z"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M5 3h10q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M8 12l5-5M9 7h4v4"/></svg>'; R.pen.title = words ? T('고치기') + ' (⌘/)' : T('원래 앱에서 고치기'); R.pen.setAttribute('aria-label', R.pen.title)
    drawTabs(); seeTab(); look()
    if (fresh) { R.note.hidden = true; R.side.replaceChildren(); t.bad = false }
    R.editor.hidden = s.mode === 'view'; if (s.mode !== 'view') fillEditor(t, fresh)
    R.paper.hidden = !words; R.sheets.hidden = !t.pages; R.html.hidden = true
    R.side.hidden = !s.toc || s.mode === 'edit' || R.toc.disabled
    if (s.mode === 'edit') { shown(); R.stage.hidden = true; return }
    R.stage.hidden = false
    if (t.kind === 'html') {        // 앱처럼 인터넷은 막고, 문서 안의 스크립트만 돈다
      R.html.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:">` + t.text
      R.html.hidden = false; shown(); return
    }
    if (t.pages) {
      if (fresh) { R.sheets.dataset.kind = t.kind; R.sheets.replaceChildren(...t.pages.map((src, i) => el('img', { src, alt: `${t.name} ${i + 1}` }))); R.sheets.scrollTop = 0 }
      shown()
    } else {
      if (fresh) R.wait.hidden = false
      try { await paint(t, fresh) } catch { say(T('데모를 불러오지 못했어요'), T('인터넷 연결을 확인하고 다시 눌러 주세요.')) }
      if (turn !== s.turn) return
      shown()
    }
    if (s.toc) drawSide()
  }
  const look = () => { for (const k of ['width', 'body', 'head']) root.dataset[k] = s[k] }

  // ── 목차 · 쪽 목록 ──
  function drawSide() {
    const t = tab(); if (R.side.hidden) return
    if (t.pages) return R.side.replaceChildren(el('h4', { textContent: T('#쪽', t.pages.length) }), ...t.pages.map((src, i) => { const b = el('button', { type: 'button', className: 'thumb', ariaLabel: T('#쪽으로', i + 1), onclick: () => { R.sheets.scrollTop = R.sheets.children[i].offsetTop - 12 } }, el('img', { src, alt: '' }), el('span', { textContent: i + 1 })); return b }))
    const list = t.kind === 'markdown' ? heads() : []
    R.side.replaceChildren(el('h4', { textContent: T('목차') }), ...list.map((h) => { const n = +h.tagName[1], b = el('button', { type: 'button', textContent: h.textContent, onclick: () => { R.paper.scrollTop += h.getBoundingClientRect().top - R.paper.getBoundingClientRect().top - 20 } }); b.style.paddingLeft = 12 + (n - 1) * 12 + 'px'; b.dataset.level = n; return b }))
    if (!list.length) R.side.append(el('p', { textContent: T('제목이 없는 문서예요') }))
  }

  // ── 고치기 ──
  function toggleEdit() {
    const t = tab()
    if (!isWords(t.kind)) return say(T('고칠 때는 원래 앱으로'), T('Mac 앱에서 이 버튼을 누르면 한컴오피스나 Word 같은 원래 앱이 바로 열립니다.'))
    s.mode = s.mode !== 'view' ? 'view' : small.matches || t.kind === 'text' ? 'edit' : 'split'
    draw(false)
    if (s.mode !== 'view') R.ta.focus({ preventScroll: true })
  }
  function fillEditor(t, fresh) { if (R.ta.value !== t.text) R.ta.value = t.text; paintEditor(t); if (fresh) R.edit.scrollTop = 0 }
  function paintEditor(t) { R.hl.innerHTML = paintSource(t.text, t.kind); place() }
  function place() { const v = R.ta.value.slice(0, R.ta.selectionStart); R.pos.textContent = `${v.split('\n').length}:${R.ta.selectionStart - v.lastIndexOf('\n')}` }
  let soon = 0
  R.ta.addEventListener('input', () => {
    const t = tab(); t.text = R.ta.value; paintEditor(t); s.wrote = performance.now(); drawTabs()
    clearTimeout(soon); soon = setTimeout(() => { if (s.mode === 'split') paint(t).then(() => { if (s.toc) drawSide() }) }, 140)
  })
  for (const ev of ['keyup', 'click']) R.ta.addEventListener(ev, place)
  R.edit.addEventListener('scroll', () => { if (s.mode === 'split' && performance.now() - (s.pulled ?? 0) > 400) { s.wrote = performance.now(); roll(R.paper, ratio(R.edit)) } }, { passive: true })

  // ── 도구 ──
  R.pen.onclick = toggleEdit
  R.toc.onclick = () => { s.toc = !s.toc; draw(false) }
  R.open.onclick = () => R.file.click()
  R.file.onchange = () => { [...R.file.files].forEach(openFile); R.file.value = '' }
  for (const [b, p] of [[R.width, R.widths], [R.type, R.types]]) b.onclick = () => { const was = p.hidden; R.widths.hidden = R.types.hidden = true; p.hidden = !was; const r = b.getBoundingClientRect(), o = root.getBoundingClientRect(); p.style.right = Math.max(8, o.right - r.right - 40) + 'px' }
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pop,[data-r=width],[data-r=type]')) R.widths.hidden = R.types.hidden = true })
  const mark = () => $$('[data-set]', root).forEach((b) => b.setAttribute('aria-pressed', s[b.dataset.set] === b.dataset.v))
  $$('[data-set]', root).forEach((b) => { b.onclick = async () => { s[b.dataset.set] = b.dataset.v; mark(); if (b.dataset.set === 'theme') { clearDiagramCache(); draw(false) } else look() } }); mark()
  addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === '/' && root.contains(document.activeElement)) { e.preventDefault(); toggleEdit() } if (e.key === 'Escape') R.widths.hidden = R.types.hidden = true })
  small.addEventListener('change', () => draw(true)); addEventListener('resize', seeTab)
  // 파일은 페이지 어디에 놓아도 열린다
  let deep = 0; const files = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files')
  addEventListener('dragenter', (e) => { if (files(e)) { deep++; root.classList.add('drop') } }); addEventListener('dragleave', (e) => { if (files(e) && --deep <= 0) { deep = 0; root.classList.remove('drop') } })
  addEventListener('dragover', (e) => { if (files(e)) e.preventDefault() })
  addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); deep = 0; root.classList.remove('drop'); root.scrollIntoView({ block: 'center', behavior: 'smooth' }); [...e.dataTransfer.files].forEach(openFile) })
  return { openSample, openFile, pick: () => R.file.click(), state: s, tabs }
}
