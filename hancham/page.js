import { openApp, SAMPLES } from './app.js'
import { T } from './strings.js'
const BASE = new URL('.', import.meta.url).href
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const app = openApp($('#win'))
window.hancham = app

// 책상 위의 예시 문서들
const COLOR = { talk: '#fff', form: '#9FD8F0', letter: '#2F5FB3', cost: '#2C7A4B', slides: '#D4502F', people: '#F2D14B', poster: '#7A56B8' }
for (const it of SAMPLES) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.id = it.id; b.style.setProperty('--c', COLOR[it.id])
  b.innerHTML = `<i>${it.name.split('.').pop()}</i><span>${it.label}</span>`; b.setAttribute('aria-label', `${it.label} ${T('예시 문서 열기')}`)
  b.onclick = () => app.openSample(it); $('#deck').append(b)
}
const mine = document.createElement('button'); mine.type = 'button'; mine.className = 'mine'; mine.innerHTML = '<i>+</i><span>' + T('내 파일 열기') + '</span>'; mine.onclick = app.pick; $('#deck').append(mine)
app.openSample(SAMPLES[0])

// 원문과 비교
const cut = $('#cut'), range = cut.querySelector('input'); range.oninput = () => cut.style.setProperty('--x', range.value + '%')

$('#tryEdit').onclick = async () => { $('#app').scrollIntoView({ behavior: 'smooth' }); await app.openSample(SAMPLES[0]); if (app.state.mode === 'view') $('[data-r=pen]').click() }

// 실제 앱 화면
$$('[data-shot]').forEach((f) => { const i = new Image(); i.loading = 'lazy'; i.alt = f.dataset.alt; i.onerror = () => { f.classList.add('none') }; i.src = `${BASE}shots/${f.dataset.shot}.jpg`; f.append(i) })

// 받기 — 새 버전이 올라오면 바로 그 파일로
fetch('https://api.github.com/repos/putchamoe/hannun-releases/releases/latest').then((r) => (r.ok ? r.json() : null)).then((rel) => {
  const dmg = rel?.assets?.find((a) => a.name.endsWith('.dmg')); if (!dmg) return
  $$('[data-dl]').forEach((a) => { a.href = dmg.browser_download_url })
  $$('[data-ver]').forEach((e) => { e.textContent = `${rel.tag_name.replace(/^v/, '')} · ${e.textContent}` })
}).catch(() => {})

// 언어 — 바깥을 누르면 닫힌다
addEventListener('click', (e) => { const d = $('.lang'); if (d?.open && !d.contains(e.target)) d.open = false })
