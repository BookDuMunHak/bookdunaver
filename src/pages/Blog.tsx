import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ClipboardCopy, FolderOpen, Monitor, Smartphone } from 'lucide-react'
import { AssetImage } from '../components/AssetImage'
import { Preview, formatDate } from '../components/Preview'
import { blockText, type Asset, type Post } from '../types/post'
import { CopyPanel } from './Editor'

export function BlogHome({posts, assets}: {posts: Post[]; assets: Asset[]}) {
  const [category, setCategory] = useState('')
  const categories = [...new Set(posts.map(post => post.category).filter(Boolean))]
  const filtered = posts.filter(post => !category || post.category === category).sort((a, b) => b.created.localeCompare(a.created))
  return <div className="blog-shell">
    <header className="blog-cover"><div className="blog-cover-icon"><BookOpen size={29} strokeWidth={1.6} /></div>
      <div><h1>BookDu Naver Blog Studio</h1><p>책과 일상, 기술에 관한 글을 모아두는 가상 블로그</p></div>
    </header>
    <div className="blog-columns">
      <aside className="blog-aside" aria-label="블로그 프로필과 카테고리">
        <div className="blog-profile"><span className="brand-mark"><BookOpen size={19} /></span><div><strong>BookDu</strong><p>개인용 블로그 작업실</p></div></div>
        <nav aria-label="블로그 카테고리"><h2><FolderOpen size={16} />카테고리</h2>
          {['', ...categories].map(value => <button key={value} aria-pressed={value === category} onClick={() => setCategory(value)}>
            <span>{value || '전체 게시물'}</span><span>{value ? posts.filter(post => post.category === value).length : posts.length}</span>
          </button>)}
        </nav>
      </aside>
      <section className="blog-feed" aria-label="블로그 게시물">
        <h2>{category || '전체 게시물'} <span>{filtered.length}</span></h2>
        {filtered.map(post => {
          const cover = post.blocks.find(block => block.type === 'image' && block.imageId)
          const asset = assets.find(item => item.id === cover?.imageId)
          const summary = post.blocks.filter(block => block.type === 'paragraph').map(blockText).find(line => line.trim())
          return <a className="blog-card" key={post.id} href={'#/blog/post/' + encodeURIComponent(post.id)}>
            {asset && <div className="blog-card-thumb"><AssetImage asset={asset} alt="" /></div>}
            <div className="blog-card-main">
              <span className="blog-card-category">{post.category}{post.sample && <span className="sample">샘플</span>}</span>
              <h3>{post.title || '제목 없는 게시물'}</h3>
              {summary && <p>{summary}</p>}
              <time dateTime={post.created}>{formatDate(post.created)}</time>
            </div>
            <ArrowRight size={17} className="blog-card-arrow" />
          </a>
        })}
        {!filtered.length && <div className="empty">표시할 게시물이 없습니다.</div>}
      </section>
    </div>
  </div>
}

export function BlogPost({post, assets, notify}: {post?: Post; assets: Asset[]; notify: (message: string) => void}) {
  const [mobile, setMobile] = useState(false)
  const [showCopy, setShowCopy] = useState(false)
  return <div className="editor-page">
    <div className="blog-post-head">
      <a className="button ghost" href="#/blog"><ArrowLeft size={17} />블로그 홈</a>
      {post && <div className="button-group">
        <div className="toggle" aria-label="미리보기 너비">
          <button aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={16} />PC</button>
          <button aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={16} />모바일</button>
        </div>
        <button className="button secondary" aria-expanded={showCopy} onClick={() => setShowCopy(!showCopy)}><ClipboardCopy size={16} />복사 및 다운로드</button>
      </div>}
    </div>
    {post ? <><Preview post={post} assets={assets} mobile={mobile} />{showCopy && <CopyPanel post={post} assets={assets} notify={notify} />}</>
      : <div className="empty">이 브라우저에서 게시물을 찾을 수 없습니다.</div>}
  </div>
}
