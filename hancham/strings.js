// 앱 창에서 쓰는 말 — 한국어 원문이 열쇠
const W = { en: 1, ja: 2, zh: 3 }
export const LANG = document.documentElement.lang.slice(0, 2)
const D = [
['여기서는 열 수 없는 문서예요','This document can’t open here','ここでは開けない書類です','这里打不开这份文档'],['앱에서는 옆에 있는 문서가 새 탭으로 열립니다.','In the app, a neighboring document opens in a new tab.','アプリでは、隣にある書類が新しいタブで開きます。','在应用里，旁边的文档会在新标签页中打开。'],
['문서','Document','書類','文档'],['데모를 불러오지 못했어요','The demo didn’t load','デモを読み込めませんでした','演示没能加载'],
['고친 문서','Edited','編集済み','已修改'],['닫기','Close','閉じる','关闭'],
['예시 문서를 받지 못했어요','Couldn’t load the sample','サンプルを読み込めませんでした','没能加载示例文档'],['인터넷 연결을 확인하고 다시 눌러 주세요.','Check your connection and try again.','接続を確認して、もう一度押してください。','请检查网络后再点一次。'],
['옛 형식은 열지 않아요','Older formats don’t open','古い形式は開けません','不支持旧格式'],['.doc · .xls · .ppt 대신 .docx · .xlsx · .pptx 를 열어 주세요.','Use .docx, .xlsx or .pptx instead of .doc, .xls or .ppt.','.doc · .xls · .ppt の代わりに .docx · .xlsx · .pptx を開いてください。','请改用 .docx、.xlsx、.pptx，而不是 .doc、.xls、.ppt。'],
['이 형식은 앱에서 열어 보세요','Open this one in the app','この形式はアプリで開いてください','这种格式请在应用里打开'],['이 페이지의 데모는 마크다운 · 텍스트 · JSON · HTML만 엽니다.','The demo on this page opens only Markdown, text, JSON and HTML.','このページのデモで開けるのは Markdown · テキスト · JSON · HTML だけです。','本页的演示只能打开 Markdown、文本、JSON 和 HTML。'],['한참이 여는 형식이 아니에요','Hancham doesn’t open this format','ハンチャムでは開けない形式です','Hancham 不支持这种格式'],
['고치기','Edit','編集','编辑'],['원래 앱에서 고치기','Edit in Original App','元のアプリで編集','在原应用中编辑'],['목차','Contents','目次','目录'],['제목이 없는 문서예요','No headings in this document','見出しのない書類です','这份文档没有标题'],
['고칠 때는 원래 앱으로','Edit it in the original app','編集は元のアプリで','修改请用原来的应用'],['Mac 앱에서 이 버튼을 누르면 한컴오피스나 Word 같은 원래 앱이 바로 열립니다.','In the Mac app, this button opens the original app, such as Word or Hancom Office.','Mac 版でこのボタンを押すと、Word や Hancom Office など元のアプリがすぐ開きます。','在 Mac 版中按此按钮，会直接打开 Word、Hancom Office 等原应用。'],
['내 파일 열기','Open my file','自分のファイル','我的文件'],['예시 문서 열기','open sample','のサンプルを開く','打开示例'],
['한참 보는 중','Reading in Hancham','ハンチャムで見ています','正在 Hancham 中阅读'],['한참 고치는 중','Editing in Hancham','ハンチャムで直しています','正在 Hancham 中编辑'],
['한참 [|] 보는 중','Reading [|] in Hancham','ハンチャムで[|]を見ています','正在 Hancham 中阅读[|]'],['한참 [|] 고치는 중','Editing [|] in Hancham','ハンチャムで[|]を直しています','正在 Hancham 中编辑[|]'],
['#쪽','# pages','#ページ','共 # 页'],['#쪽으로','Go to page #','#ページへ','转到第 # 页'],
['마크다운','Markdown','Markdown','Markdown'],['한글','Hangul','ハングル','Hangul'],['워드','Word','Word','Word'],['엑셀','Excel','Excel','Excel'],['파워포인트','PowerPoint','PowerPoint','PowerPoint'],
['겨울밤-북토크.md','winter-book-talk.md','冬の夜の読書会.md','冬夜读书会.md'],['초대-안내문.docx','invitation.docx','ご案内.docx','邀请函.docx'],['비용-정산.xlsx','event-costs.xlsx','費用の精算.xlsx','费用结算.xlsx'],['발표자료.pptx','slides.pptx','発表資料.pptx','演示文稿.pptx'],['참가자.json','guests.json','参加者.json','参加者.json'],['포스터.html','poster.html','ポスター.html','海报.html'],
]
const M = new Map(D.map((r) => [r[0], r[W[LANG]]]))
export const T = (ko, n) => { const s = LANG === 'ko' ? ko : M.get(ko) ?? (console.error('옮기지 않은 말', ko), ko); return n === undefined ? s : s.replace('#', n) }
