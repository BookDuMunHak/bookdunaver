import { useLayoutEffect, useRef, type ClipboardEvent, type ReactNode } from 'react'
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, GripVertical, Italic, Link, List, ListOrdered, Trash2 } from 'lucide-react'
import { colors, safeLink, type Asset, type Block, type BlockType, type Run } from '../types/post'
import { AssetImage } from './AssetImage'

export const blockLabels: Record<BlockType, string> = {
  paragraph: '본문', heading: '소제목', image: '이미지', quote: '인용문', divider: '구분선', list: '목록',
}

function readRuns(element: HTMLElement): Run[][] {
  const lines: Run[][] = [[]]
  const newline = () => lines.push([])
  function visit(node: Node, inherited: Omit<Run, 'text'>) {
    if (node.nodeType === Node.TEXT_NODE) {
      const pieces = (node.textContent || '').split('\n')
      pieces.forEach((text, index) => {
        if (index) newline()
        if (text) lines.at(-1)!.push({ ...inherited, text })
      })
      return
    }
    if (!(node instanceof HTMLElement)) return
    const tag = node.tagName
    if (tag === 'BR') { newline(); return }
    const separate = ['DIV', 'P', 'LI'].includes(tag)
    if (separate && lines.at(-1)!.length) newline()
    const style = node.style
    const foreground = (node.getAttribute('color') || style.color).toLowerCase()
    const color = colors.find(hex => {
      const rgb = hex.slice(1).match(/../g)!.map(part => parseInt(part, 16))
      return foreground === hex || foreground === 'rgb(' + rgb.join(', ') + ')'
    })
    const next = {
      color: color ?? inherited.color,
      bold: inherited.bold || ['B', 'STRONG'].includes(tag) || style.fontWeight === 'bold' || Number(style.fontWeight) >= 600,
      emphasis: inherited.emphasis || ['I', 'EM'].includes(tag) || style.fontStyle === 'italic',
      href: tag === 'A' ? safeLink(node.getAttribute('href') || '') : inherited.href,
    }
    node.childNodes.forEach(child => visit(child, next))
    if (separate && node.nextSibling && lines.at(-1)!.length) newline()
  }
  element.childNodes.forEach(node => visit(node, {}))
  if (element.lastChild instanceof HTMLBRElement && lines.length > 1 && !lines.at(-1)!.length) lines.pop()
  return lines
}

function initField(field: HTMLElement, lines: Run[][]) {
  lines.forEach((line, index) => {
    if (index) field.append(document.createElement('br'))
    for (const run of line) {
      let node: Node = document.createTextNode(run.text)
      const tags = [run.bold && 'strong', run.emphasis && 'em', run.color && 'span', safeLink(run.href) && 'a']
      for (const tag of tags) {
        if (!tag) continue
        const wrapper = document.createElement(tag)
        if (tag === 'span') wrapper.style.color = run.color!
        if (tag === 'a') wrapper.setAttribute('href', safeLink(run.href)!)
        wrapper.append(node)
        node = wrapper
      }
      field.append(node)
    }
  })
}

function Tool({label, children, onClick, active, disabled}: {
  label: string; children: ReactNode; onClick: () => void; active?: boolean; disabled?: boolean
}) {
  return <button type="button" className={'icon-btn ' + (active ? 'active' : '')} title={label} aria-label={label}
    aria-pressed={active} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={onClick}>{children}</button>
}

export function BlockEditor({block, asset, index, total, update, move, remove, upload}: {
  block: Block; asset?: Asset; index: number; total: number
  update: (patch: Partial<Block>) => void; move: (step: number) => void; remove: () => void; upload: (file: File) => void
}) {
  const field = useRef<HTMLDivElement>(null)
  const cursor = useRef<Range | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    const target = field.current
    if (target) initField(target, block.lines)
    return () => target?.replaceChildren()
    // Editable DOM owns the caret and undo history for this block's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const save = () => { if (field.current) update({lines: readRuns(field.current)}) }
  function remember() {
    const selection = window.getSelection()
    if (selection?.rangeCount && field.current?.contains(selection.getRangeAt(0).commonAncestorContainer)) cursor.current = selection.getRangeAt(0).cloneRange()
  }
  function format(command: string, value?: string) {
    const editor = field.current
    if (!editor) return
    editor.focus()
    const selection = window.getSelection()
    if (cursor.current && editor.contains(cursor.current.commonAncestorContainer)) {
      selection?.removeAllRanges()
      selection?.addRange(cursor.current)
    }
    document.execCommand(command, false, value)
    remember()
    save()
  }
  function link() {
    if (!cursor.current || cursor.current.collapsed) {
      window.alert('링크를 적용할 글자를 먼저 선택해 주세요.')
      return
    }
    const value = window.prompt('링크 주소를 입력하세요. 지우려면 빈칸으로 확인하세요.')
    if (value === null) return
    if (!value.trim()) { format('unlink'); return }
    const href = safeLink(value.trim())
    if (href) format('createLink', href)
    else window.alert('http, https 또는 mailto 주소를 입력해 주세요.')
  }
  function paste(event: ClipboardEvent) {
    event.preventDefault()
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
    save()
  }
  const textBlock = block.type !== 'image' && block.type !== 'divider'
  return <section className="edit-block">
    <div className="block-bar">
      <span className="block-label"><GripVertical size={15} />{blockLabels[block.type]}</span>
      <div className="block-actions">
        <Tool label="위로 이동" disabled={index === 0} onClick={() => move(-1)}><ArrowUp size={15} /></Tool>
        <Tool label="아래로 이동" disabled={index === total - 1} onClick={() => move(1)}><ArrowDown size={15} /></Tool>
        <Tool label="블록 삭제" onClick={remove}><Trash2 size={15} /></Tool>
      </div>
    </div>
    {block.type !== 'divider' && <div className="block-tools">
      {textBlock && <>
        <Tool label="굵게" onClick={() => format('bold')}><Bold size={16} /></Tool>
        <Tool label="강조" onClick={() => format('italic')}><Italic size={16} /></Tool>
        <Tool label="링크" onClick={link}><Link size={15} /></Tool>
        <select aria-label="글자색" title="글자색" value="" onChange={event => format('foreColor', event.target.value)}>
          <option value="" disabled>색상</option>{colors.map((color, i) => <option key={color} value={color}>{['기본', '녹색', '빨강', '파랑'][i]}</option>)}
        </select>
        <span className="tool-divider" />
      </>}
      <Tool label="왼쪽 정렬" active={block.align === 'left'} onClick={() => update({align:'left'})}><AlignLeft size={16} /></Tool>
      <Tool label="가운데 정렬" active={block.align === 'center'} onClick={() => update({align:'center'})}><AlignCenter size={16} /></Tool>
      <Tool label="오른쪽 정렬" active={block.align === 'right'} onClick={() => update({align:'right'})}><AlignRight size={16} /></Tool>
      {block.type === 'list' && <>
        <Tool label="글머리 기호" active={!block.ordered} onClick={() => update({ordered:false})}><List size={16} /></Tool>
        <Tool label="번호 목록" active={!!block.ordered} onClick={() => update({ordered:true})}><ListOrdered size={16} /></Tool>
      </>}
    </div>}
    {textBlock && <div ref={field} className={'edit-field edit-' + block.type} contentEditable suppressContentEditableWarning
      role="textbox" aria-multiline="true" aria-label={blockLabels[block.type] + ' 편집'} data-placeholder={block.type === 'list' ? '항목마다 줄을 바꿔 입력하세요' : '여기에 입력하세요'}
      style={{textAlign:block.align}} onInput={() => {remember(); save()}} onMouseUp={remember} onKeyUp={remember} onBlur={remember} onPaste={paste} />}
    {block.type === 'divider' && <hr className="edit-divider" />}
    {block.type === 'image' && <div className="image-editor">
      <div style={{textAlign:block.align}}><AssetImage asset={asset} alt={block.caption || asset?.name || ''} /></div>
      <div className="image-settings">
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={event => {
          const file = event.target.files?.[0]
          if (file) upload(file)
          event.target.value = ''
        }} />
        <button type="button" className="button secondary small" onClick={() => fileInput.current?.click()}>{asset ? '이미지 바꾸기' : '이미지 선택'}</button>
        {asset && <span className="muted asset-name">{asset.name}</span>}
        <label>너비 <select value={block.width ?? 100} onChange={event => update({width:Number(event.target.value)})}>
          {[...new Set([25, 50, 75, 100, block.width ?? 100])].sort((a,b) => a-b).map(size => <option key={size} value={size}>{size}%</option>)}
        </select></label>
      </div>
      <input aria-label="이미지 설명" placeholder="이미지 설명" value={block.caption || ''} onChange={event => update({caption:event.target.value})} />
    </div>}
  </section>
}
