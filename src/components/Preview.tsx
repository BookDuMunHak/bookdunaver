import { Fragment } from 'react'
import { AssetImage } from './AssetImage'
import { safeLink, type Asset, type Post, type Run } from '../types/post'

export const formatDate = (date: string) => new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Seoul',
}).format(new Date(date))

function Runs({line}: {line: Run[]}) {
  return line.map((run, i) => {
    let node = <span style={{color: run.color}}>{run.text}</span>
    if (run.bold) node = <strong>{node}</strong>
    if (run.emphasis) node = <em>{node}</em>
    const link = safeLink(run.href)
    if (link) node = <a href={link} target="_blank" rel="noreferrer">{node}</a>
    return <Fragment key={i}>{node}</Fragment>
  })
}

export function Preview({post, assets, mobile}: {post: Post; assets: Asset[]; mobile: boolean}) {
  return <article className={'article ' + (mobile ? 'article-mobile' : '')} data-testid="article">
    <header className="article-brand">BookDu Naver Blog Studio</header>
    <div className="article-inner">
      <header className="article-title">
        <p>{post.category}</p>
        <h1>{post.title || '제목 없는 게시물'}</h1>
        <time dateTime={post.created}>{formatDate(post.created)}</time>
      </header>
      <div className="article-body">
        {post.blocks.map(block => {
          const style = {textAlign: block.align}
          const lines = block.lines.map((line, i) => <Fragment key={i}>{i > 0 && <br />}<Runs line={line} /></Fragment>)
          if (block.type === 'heading') return <h2 key={block.id} style={style}>{lines}</h2>
          if (block.type === 'quote') return <blockquote key={block.id} style={style}>{lines}</blockquote>
          if (block.type === 'divider') return <hr key={block.id} />
          if (block.type === 'image') {
            const asset = assets.find(item => item.id === block.imageId)
            return asset && <figure key={block.id} style={style}><div style={{width: (block.width ?? 100) + '%'}}>
              <AssetImage asset={asset} alt={block.caption || asset.name} />
              {block.caption && <figcaption>{block.caption}</figcaption>}
            </div></figure>
          }
          if (block.type === 'list') {
            const List = block.ordered ? 'ol' : 'ul'
            return <List key={block.id} style={style}>{block.lines.map((line, i) => <li key={i}><Runs line={line} /></li>)}</List>
          }
          return <p key={block.id} style={style}>{lines}</p>
        })}
      </div>
      {!!post.tags.length && <footer className="article-tags">{post.tags.map(tag => <span key={tag}>#{tag}</span>)}</footer>}
    </div>
  </article>
}
