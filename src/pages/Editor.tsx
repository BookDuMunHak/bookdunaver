import { useState, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronDown, ClipboardCopy, Download, Eye, FileText, Image, List, Minus, Monitor, PenLine, Plus, Quote, Smartphone, Type, X } from 'lucide-react'
import { BlockEditor, blockLabels } from '../components/BlockEditor'
import { Preview } from '../components/Preview'
import { bodyContent, copyText, download, downloadImages, postImages } from '../lib/transfer'
import { imageAsset } from '../lib/storage'
import { blockText, categories, newBlock, statuses, type Asset, type Block, type BlockType, type Post } from '../types/post'

const blockOptions = [
  {type:'paragraph', Icon:FileText}, {type:'heading', Icon:Type}, {type:'image', Icon:Image},
  {type:'quote', Icon:Quote}, {type:'divider', Icon:Minus}, {type:'list', Icon:List},
] as const
type Tab = 'edit' | 'preview' | 'copy'

export function CopyPanel({post, assets, notify}: {post: Post; assets: Asset[]; notify: (text: string) => void}) {
  const [manual, setManual] = useState('')
  const [showManual, setShowManual] = useState(false)
  const [zipping, setZipping] = useState(false)
  const body = bodyContent(post)
  const tags = post.tags.map(tag => '#' + tag).join(' ')
  const images = postImages(post, assets)
  async function copy(plain: string, html?: string) {
    const result = await copyText(plain, html)
    if (result === 'manual') {
      setManual(plain)
      setShowManual(true)
      return
    }
    setShowManual(false)
    notify(result === 'plain' && html ? '일반 텍스트로 복사했습니다.' : '클립보드에 복사했습니다.')
  }
  const actions: {name:string; detail:string; run:() => void}[] = [
    {name:'제목 복사', detail:'게시물 제목 입력란에 붙여넣으세요.', run:() => void copy(post.title)},
    {name:'본문 서식 복사', detail:'강조, 링크, 목록 등의 기본 서식을 함께 복사합니다.', run:() => void copy(body.plain, body.html)},
    {name:'본문 일반 텍스트 복사', detail:'문단 사이의 줄바꿈을 유지합니다.', run:() => void copy(body.plain)},
    {name:'태그 복사', detail:'태그를 #으로 구분해 복사합니다.', run:() => void copy(tags)},
    {name:'전체 텍스트 복사', detail:'제목, 본문, 태그를 한 번에 복사합니다.', run:() => void copy([post.title, body.plain, tags].filter(Boolean).join('\n\n'))},
  ]
  return <div className="copy-panel">
    <h2>네이버로 옮기기</h2><p>제목과 본문을 각 입력란에 붙여넣고 태그를 추가하세요. 붙여넣은 서식은 네이버에서 다르게 보일 수 있습니다.</p>
    <div className="copy-actions">{actions.map(action => <div className="copy-row" key={action.name}><div><strong>{action.name}</strong><p>{action.detail}</p></div>
      <button className="button secondary small" onClick={action.run} aria-label={action.name}><ClipboardCopy size={15} />복사</button></div>)}</div>
    {showManual && <label className="manual">자동 복사가 제한되어 있습니다. 선택된 텍스트를 직접 복사하세요.
      <textarea autoFocus readOnly value={manual} onFocus={event => event.target.select()} />
    </label>}
    <div className="copy-images"><div className="section-heading"><div><h2>본문 이미지</h2><p>원본을 내려받아 본문 속 이미지 번호 순서대로 직접 업로드하세요.</p></div>
      <button className="button secondary" disabled={zipping || !images.some(item => item.asset)} onClick={async () => {
        setZipping(true)
        try { await downloadImages(post, assets) } catch { notify('이미지 ZIP을 만드는 중 오류가 발생했습니다.') }
        finally { setZipping(false) }
      }}><Download size={16} />{zipping ? 'ZIP 만드는 중…' : '이미지 일괄 다운로드'}</button></div>
      {images.map(({block, order, asset}) => <div className="copy-row" key={block.id}><div><strong>{String(order).padStart(2, '0')} · {asset?.name || '이미지 없음'}</strong><p>{block.caption || '이미지 설명 없음'}</p></div>
        <div className="button-group">
          <button className="button secondary small" onClick={() => asset && download(asset.blob, asset.name)} disabled={!asset}>원본 다운로드</button>
          <button className="button secondary small" onClick={() => void copy(block.caption || '')} disabled={!block.caption}>설명 복사</button>
        </div>
      </div>)}
      {!images.length && <div className="empty">첨부 이미지가 없습니다.</div>}
    </div>
  </div>
}

export function Editor({post, assets, update, back, notify, saveState, retry}: {
  post: Post; assets: Asset[]; update: (patch: Partial<Post>, asset?: Asset) => void
  back: () => void; notify:(text:string) => void; saveState: string; retry: () => void
}) {
  const [tab, setTab] = useState<Tab>('edit')
  const [mobile, setMobile] = useState(false)
  const [tag, setTag] = useState('')
  function addTags(input: string) {
    const items = input.split(/[,\n]/).map(value => value.trim().replace(/^#+/, '')).filter(Boolean)
    if (items.length) update({tags:[...new Set([...post.tags, ...items])]})
    setTag('')
  }
  function patchBlock(id: string, patch: Partial<Block>, asset?: Asset) {
    update({blocks:post.blocks.map(block => block.id === id ? {...block, ...patch} : block)}, asset)
  }
  function move(index: number, step: number) {
    const blocks = [...post.blocks]
    const target = index + step
    if (target < 0 || target >= blocks.length) return
    ;[blocks[index], blocks[target]] = [blocks[target], blocks[index]]
    update({blocks})
  }
  const chars = Array.from(post.blocks.map(block => block.type === 'image' ? block.caption || '' : blockText(block)).join('').normalize('NFC')).length
  const tabs: {id:Tab; label:string; icon:ReactNode}[] = [
    {id:'edit', label:'편집', icon:<PenLine size={17} />}, {id:'preview', label:'미리보기', icon:<Eye size={18} />},
    {id:'copy', label:'복사 및 다운로드', icon:<ClipboardCopy size={17} />},
  ]
  return <div className="editor-page">
    <div className="editor-head">
      <button className="button ghost" onClick={back}><ArrowLeft size={17} />게시물 목록</button>
      <div className="editor-head-right">
        {saveState === '저장 실패' ? <button className="button secondary small" onClick={retry}>저장 실패 · 다시 시도</button> : <span className="save-state" role="status"><Check size={15} />{saveState}</span>}
        <label className="status-picker"><select aria-label="게시물 상태" value={post.status} onChange={event => update({status:event.target.value as Post['status']})}>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select><ChevronDown size={15} /></label>
      </div>
    </div>
    <nav className="editor-tabs" aria-label="게시물 작업">
      {tabs.map(item => <button key={item.id} aria-pressed={tab === item.id} className={tab === item.id ? 'selected' : ''} onClick={() => setTab(item.id)}>{item.icon}{item.label}</button>)}
    </nav>
    <div className="editing" hidden={tab !== 'edit'}>
      <div className="metadata">
        <label>카테고리<input list="post-categories" aria-label="카테고리" value={post.category} onChange={event => update({category:event.target.value})} /></label>
        <datalist id="post-categories">{[...new Set([...categories, post.category])].filter(Boolean).map(category => <option key={category} value={category} />)}</datalist>
        {post.sample && <span className="sample">샘플 게시물</span>}
        <input className="title-input" aria-label="게시물 제목" placeholder="제목을 입력하세요" value={post.title} onChange={event => update({title:event.target.value})} />
      </div>
      <div className="writing-head"><h2>본문</h2><span aria-label="본문 글자 수">{chars.toLocaleString()}자</span></div>
      <div className="blocks">{post.blocks.map((block, index) => <BlockEditor key={block.id}
        block={block} index={index} total={post.blocks.length} asset={assets.find(asset => asset.id === block.imageId)}
        update={patch => patchBlock(block.id, patch)} move={step => move(index, step)}
        remove={() => {
          if ((block.imageId || blockText(block).trim()) && !window.confirm('이 블록을 삭제할까요?')) return
          update({blocks:post.blocks.filter(item => item.id !== block.id)})
        }}
        upload={file => {
          try {
            const asset = imageAsset(file)
            patchBlock(block.id, {imageId:asset.id}, asset)
          } catch (error) { notify(error instanceof Error ? error.message : '이미지를 저장할 수 없습니다.') }
        }} />)}</div>
      <div className="add-blocks" aria-label="블록 추가">{blockOptions.map(({type, Icon}) =>
        <button className="button secondary small" key={type} onClick={() => update({blocks:[...post.blocks, newBlock(type as BlockType)]})}><Icon size={16} />{blockLabels[type]} 추가</button>)}</div>
      <div className="tags-editor"><label htmlFor="tag-input">태그</label>
        <div className="tag-items">{post.tags.map(value => <span className="tag" key={value}>#{value}<button className="icon-btn" aria-label={value + ' 태그 삭제'} onClick={() => update({tags:post.tags.filter(item => item !== value)})}><X size={13} /></button></span>)}</div>
        <div className="tag-entry"><input id="tag-input" placeholder="태그 입력 후 Enter" value={tag} onChange={event => setTag(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addTags(tag) }
          }} onBlur={() => {if (tag.trim()) addTags(tag)}} />
          <button className="button secondary small" onMouseDown={event => event.preventDefault()} onClick={() => addTags(tag)}><Plus size={16} /> 추가</button></div>
      </div>
    </div>
    {tab === 'preview' && <div className="preview-page"><div className="preview-controls"><p>네이버의 실제 게시 화면과 차이가 있을 수 있습니다.</p>
      <div className="toggle" aria-label="미리보기 너비">
        <button aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={16} />PC</button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={16} />모바일</button>
      </div></div><Preview post={post} assets={assets} mobile={mobile} /></div>}
    {tab === 'copy' && <CopyPanel post={post} assets={assets} notify={notify} />}
  </div>
}
