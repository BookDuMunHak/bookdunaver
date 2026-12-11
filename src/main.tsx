import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, ChevronDown, Database, Download, LayoutDashboard, Upload, X } from 'lucide-react'
import { BlogHome, BlogPost } from './pages/Blog'
import { Dashboard } from './pages/Dashboard'
import { Editor } from './pages/Editor'
import { backup, deletePost, importRecords, load, savePost } from './lib/storage'
import { download } from './lib/transfer'
import { newPost, uid, type Asset, type Post } from './types/post'
import './styles.css'

function App() {
  const [data, setData] = useState<{posts:Post[]; assets:Asset[]} | null>(null)
  const [loadError, setLoadError] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [route, setRoute] = useState(() => location.hash)
  const blog = route === '#/blog' || route.startsWith('#/blog/post/')
  const detail = route.startsWith('#/blog/post/')
  const blogPost = detail ? data?.posts.find(post => '#/blog/post/' + encodeURIComponent(post.id) === route) : undefined
  const [toast, setToast] = useState('')
  const [saveState, setSaveState] = useState('저장됨')
  const [menu, setMenu] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const backupMenu = useRef<HTMLDivElement>(null)
  const queue = useRef(Promise.resolve())
  const saveVersion = useRef(0)
  const failed = useRef(new Map<string, Post>())
  const assetsRef = useRef(new Map<string, Asset>())
  const toastTimer = useRef<number | undefined>(undefined)
  const active = data?.posts.find(post => post.id === selected)
  useEffect(() => {
    const onRoute = () => { setRoute(location.hash); setSelected(null) }
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [])
  function goHome() {
    setSelected(null)
    if (location.hash) location.hash = ''
  }
  function notify(message: string) {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 4200)
  }
  useEffect(() => {
    load().then(setData).catch(() => setLoadError('작업실 데이터를 열 수 없습니다. 브라우저 저장소 권한과 연결 상태를 확인한 뒤 다시 시도해 주세요.'))
  }, [])
  useEffect(() => {
    function close(event: PointerEvent) {
      if (event.target instanceof Node && !backupMenu.current?.contains(event.target)) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  function persist(post: Post, asset?: Asset) {
    if (asset) assetsRef.current.set(asset.id, asset)
    const version = ++saveVersion.current
    setSaveState('저장 중…')
    queue.current = queue.current.then(async () => {
      try {
        const missing = post.blocks.map(block => block.imageId && assetsRef.current.get(block.imageId)).filter((item): item is Asset => !!item)
        await savePost(post, missing)
        for (const item of missing) assetsRef.current.delete(item.id)
        failed.current.delete(post.id)
        if (saveVersion.current === version) setSaveState(failed.current.size ? '저장 실패' : '저장됨')
      } catch {
        failed.current.set(post.id, post)
        if (saveVersion.current === version) setSaveState('저장 실패')
        notify('자동 저장에 실패했습니다. 저장을 다시 시도하거나 JSON 백업을 내려받으세요.')
      }
    })
  }
  function store(post: Post, asset?: Asset) {
    setData(previous => {
      if (!previous) return previous
      const exists = previous.posts.some(item => item.id === post.id)
      return {posts:exists ? previous.posts.map(item => item.id === post.id ? post : item) : [post, ...previous.posts],
        assets:asset ? [...previous.assets, asset] : previous.assets}
    })
    persist(post, asset)
  }
  function create() {
    const post = newPost()
    store(post)
    setSelected(post.id)
  }
  function duplicate(post: Post) {
    const draft = newPost()
    store({...post, id:draft.id, created:draft.created, updated:draft.updated, title:(post.title || '제목 없는 게시물') + ' 사본',
      status:'초안', sample:false, blocks:post.blocks.map(block => ({...block, id:uid()}))})
    notify('게시물을 복제했습니다.')
  }
  function remove(post: Post) {
    if (!window.confirm('“' + (post.title || '제목 없는 게시물') + '” 게시물을 삭제할까요?')) return
    queue.current = queue.current.then(async () => {
      try {
        await deletePost(post.id)
        failed.current.delete(post.id)
        setData(previous => previous && {...previous, posts:previous.posts.filter(item => item.id !== post.id)})
        notify('게시물을 삭제했습니다.')
      } catch { notify('게시물을 삭제하지 못했습니다.') }
    })
  }
  async function exportFile() {
    setMenu(false)
    if (!data) return
    try {
      const result = await backup(data.posts, data.assets)
      download(new Blob([JSON.stringify(result, null, 2)], {type:'application/json'}), 'bookdu-backup-' + new Date().toISOString().slice(0,10) + '.json')
      notify('게시물과 이미지를 JSON으로 내보냈습니다.')
    } catch { notify('백업 파일을 만들지 못했습니다.') }
  }
  function importFile(file: File) {
    queue.current = queue.current.then(async () => {
      try {
        const records = await importRecords(JSON.parse(await file.text()))
        setData(previous => previous && {posts:[...records.posts, ...previous.posts], assets:[...records.assets, ...previous.assets]})
        notify(records.posts.length + '개의 게시물을 가져왔습니다.')
      } catch (error) {
        notify(error instanceof SyntaxError ? '올바른 JSON 파일을 선택해 주세요.' : error instanceof Error ? error.message : '가져오기에 실패했습니다.')
      }
    })
  }
  return <>
    <header className="site-header"><div className="site-header-inner">
      <button className="brand" onClick={goHome} aria-label="BookDu Naver Blog Studio 홈">
        <span className="brand-mark"><BookOpen size={22} strokeWidth={2} /></span><span><strong>BookDu Naver Blog Studio</strong><small>개인용 블로그 편집·미리보기</small></span>
      </button>
      <nav aria-label="메인 메뉴">
        <button className={'button ghost nav-home ' + (!active && !blog ? 'current' : '')} onClick={goHome}><LayoutDashboard size={16} />대시보드</button>
        <a className={'button ghost blog-nav ' + (blog ? 'current' : '')} href="#/blog"><BookOpen size={16} />블로그 보기</a>
        <div className="menu-anchor" ref={backupMenu} onKeyDown={event => { if (event.key === 'Escape') setMenu(false) }}>
          <button className="button secondary" aria-expanded={menu} disabled={!data} onClick={() => setMenu(!menu)}><Database size={16} />백업<ChevronDown size={14} /></button>
          {menu && <div className="dropdown">
            <button onClick={() => void exportFile()}><Download size={16} /> JSON 내보내기</button>
            <button onClick={() => {setMenu(false); fileInput.current?.click()}}><Upload size={16} /> JSON 가져오기</button>
          </div>}
          <input ref={fileInput} type="file" aria-label="JSON 가져오기 파일" accept=".json,application/json" hidden onChange={event => {
            const file = event.target.files?.[0]
            if (file) importFile(file)
            event.target.value = ''
          }} />
        </div>
      </nav>
    </div></header>
    <main className="site-main">
      {data ? blog ? detail ? <BlogPost key={route} post={blogPost} assets={data.assets} notify={notify} />
        : <BlogHome posts={data.posts} assets={data.assets} />
        : active ? <Editor key={active.id} post={active} assets={data.assets}
        update={(patch, asset) => store({...active, ...patch, updated:new Date().toISOString()}, asset)}
        back={() => setSelected(null)} notify={notify} saveState={saveState} retry={() => failed.current.forEach(post => persist(post))} />
        : <Dashboard posts={data.posts} assets={data.assets} create={create} open={setSelected} duplicate={duplicate} remove={remove} />
        : <div className="empty" role="status">{loadError || '작업실을 여는 중…'}{loadError && <button className="button secondary" onClick={() => location.reload()}>다시 시도</button>}</div>}
    </main>
    <footer className="site-footer"><span><BookOpen size={15} />BookDu Naver Blog Studio</span><p><Database size={14} /> 원고는 이 브라우저에 저장됩니다. 브라우저 데이터 삭제에 대비해 JSON 백업을 보관하세요.</p></footer>
    {toast && <div className="toast" role="status">{toast}<button className="icon-btn" aria-label="알림 닫기" onClick={() => setToast('')}><X size={16} /></button></div>}
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
