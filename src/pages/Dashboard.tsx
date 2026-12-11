import { useState } from 'react'
import { ArrowDown, ArrowRight, BookOpen, CheckCheck, CircleCheck, Copy, FilePenLine, FileText, FolderOpen, Plus, Search, Trash2 } from 'lucide-react'
import { categories, type Asset, type Post } from '../types/post'
import { AssetImage } from '../components/AssetImage'
import { formatDate } from '../components/Preview'

export function Dashboard({posts, assets, create, open, duplicate, remove}: {
  posts: Post[]; assets: Asset[]; create: () => void; open: (id: string) => void; duplicate: (post: Post) => void; remove: (post: Post) => void
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState(0)
  const stats = [
    { name: '전체 게시물', Icon: FolderOpen, tone:'green', test: () => true },
    { name: '작성 중', Icon: FilePenLine, tone:'amber', test: (post: Post) => ['초안', '검토 중'].includes(post.status) },
    { name: '게시 준비 완료', Icon: CircleCheck, tone:'blue', test: (post: Post) => post.status === '게시 준비 완료' },
    { name: '발행 완료', Icon: CheckCheck, tone:'purple', test: (post: Post) => post.status === '발행 완료' },
  ]
  const q = query.trim().toLocaleLowerCase()
  const filtered = posts.filter(post => stats[filter].test(post) && (!category || post.category === category)
    && [post.title, post.category, ...post.tags].some(value => value.toLocaleLowerCase().includes(q)))
    .sort((a,b) => b.updated.localeCompare(a.updated))
  return <div className="dashboard">
    <section className="hero">
      <div className="hero-content">
        <p className="eyebrow"><span /> 나의 블로그 작업실</p>
        <h1>콘텐츠 대시보드</h1>
        <p>블로그에 올릴 글을 쓰고, 게시될 모습을 미리 살펴보세요.</p>
        <button className="button primary" onClick={create}><Plus size={19} />새 게시물 작성</button>
      </div>
      <svg className="hero-art" viewBox="0 0 350 220" fill="none" aria-hidden="true">
        <circle cx="206" cy="118" r="100" fill="#e4eee1" />
        <circle cx="206" cy="118" r="80" stroke="#ccdfd0" strokeDasharray="3 5" />
        <path d="M93 81c35-10 67 1 105 25 37-25 70-34 107-23v91c-40-11-69-2-107 22-40-24-69-33-105-22z" fill="#c0d8c6" stroke="#6f9f82" strokeWidth="2" strokeLinejoin="round" />
        <path d="M104 64c33-7 60 4 94 32 32-28 63-39 95-31v96c-34-6-61 5-95 31-35-26-61-37-94-31z" fill="#fdfcf5" stroke="#6f9f82" strokeWidth="2" strokeLinejoin="round" />
        <path d="M198 96v96m-79-98c24 0 46 9 63 23m-63-4c24 0 46 9 63 23m-63-4c24 0 46 9 63 23m32-37c15-12 38-22 63-24m-63 42c15-12 38-22 63-24m-63 42c15-12 38-22 63-24" stroke="#a3bea9" strokeWidth="2" strokeLinecap="round" />
        <path d="m254 69 40-48a6 6 0 0 1 10 8l-38 49-15 8z" fill="#a2c2aa" stroke="#6f9f82" strokeWidth="2" strokeLinejoin="round" />
        <path d="m290 27 10 8M254 70l11 8M74 47v22m-11-11h22m236 93v18m-9-9h18M133 25v12m-6-6h12" stroke="#7eab8c" strokeWidth="2" strokeLinecap="round" />
        <circle cx="316" cy="67" r="3" fill="#8eb39a" /><circle cx="79" cy="138" r="3" fill="#8eb39a" />
      </svg>
    </section>
    <section className="stats" aria-label="게시물 현황">
      {stats.map(({name, Icon, tone, test}, i) => <button key={name} className={'stat ' + (filter === i ? 'stat-selected' : '')} onClick={() => setFilter(i)} aria-pressed={filter === i}>
        <span className={'stat-icon ' + tone}><Icon size={20} strokeWidth={1.8} /></span>
        <span className="stat-text"><strong>{posts.filter(test).length}</strong><span>{name}</span></span>
      </button>)}
    </section>
    <section className="recent">
      <div className="section-heading"><div><h2>최근 게시물</h2><p>작성 중인 글과 완료한 글을 한곳에서 관리하세요.</p></div>
        <div className="filters"><label className="search"><Search size={17} /><input type="search" aria-label="게시물 검색" placeholder="게시물 검색" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <select aria-label="카테고리 필터" value={category} onChange={event => setCategory(event.target.value)}><option value="">모든 카테고리</option>
            {[...new Set([...categories, ...posts.map(post => post.category)])].map(value => <option key={value}>{value}</option>)}
          </select></div>
      </div>
      <div className="post-list">
        <div className="list-head"><span>게시물</span><span>카테고리</span><span>상태</span><span>수정일 <ArrowDown size={13} /></span><span>관리</span></div>
        {filtered.map(post => {
          const image = assets.find(asset => asset.id === post.blocks.find(block => block.imageId)?.imageId)
          return <div className="post-row" key={post.id}>
            <button className="post-title" onClick={() => open(post.id)}><span className="thumb">{image ? <AssetImage asset={image} alt="" /> : <FileText size={20} />}</span>
              <span><strong>{post.title || '제목 없는 게시물'}</strong><span className="post-meta">{post.sample && <span className="sample">샘플</span>}{post.tags.slice(0, 2).map(tag => <span key={tag}>#{tag}</span>)}</span></span>
            </button>
            <span className="row-category">{post.category}</span><span className="row-status"><span className={'status status-' + ['초안', '검토 중', '게시 준비 완료', '발행 완료'].indexOf(post.status)}><i />{post.status}</span></span>
            <time className="row-date" dateTime={post.updated}>{formatDate(post.updated)}</time>
            <div className="row-actions">
              <button className="icon-btn" title="복제" aria-label="게시물 복제" onClick={() => duplicate(post)}><Copy size={15} /></button>
              <button className="icon-btn" title="삭제" aria-label="게시물 삭제" onClick={() => remove(post)}><Trash2 size={15} /></button>
              <button className="icon-btn row-open" title="열기" aria-label="게시물 열기" onClick={() => open(post.id)}><ArrowRight size={17} /></button>
            </div>
          </div>
        })}
        {!filtered.length && <div className="empty"><BookOpen size={29} /><p>{posts.length ? '조건에 맞는 게시물이 없습니다.' : '첫 게시물을 작성해 보세요.'}</p></div>}
      </div>
      <p className="list-count">{filtered.length}개의 게시물</p>
    </section>
  </div>
}
