import JSZip from 'jszip'
import { blockText, colors, safeLink, type Asset, type Post, type Run } from '../types/post'

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]!))
function inline(run: Run) {
  let html = escape(run.text).replaceAll('\n', '<br>')
  if (run.color && colors.some(color => color === run.color)) html = '<em style="font-style:normal;color:' + run.color + '">' + html + '</em>'
  if (run.bold) html = '<strong>' + html + '</strong>'
  if (run.emphasis) html = '<em>' + html + '</em>'
  const href = safeLink(run.href)
  return href ? '<a href="' + escape(href) + '">' + html + '</a>' : html
}

export function bodyContent(post: Post) {
  let imageNumber = 0
  const segments = post.blocks.map(block => {
    const alignment = ['center', 'right'].includes(block.align) ? ' style="text-align:' + block.align + '"' : ''
    const lines = block.lines.map(line => line.map(inline).join(''))
    const joined = lines.join('<br>')
    const raw = blockText(block)
    switch (block.type) {
      case 'image': {
        if (!block.imageId) return { html: '', plain: '' }
        const placeholder = '[이미지 ' + (++imageNumber) + ']' + (block.caption ? ' ' + block.caption : '')
        return { html: '<p' + alignment + '>' + escape(placeholder) + '</p>', plain: placeholder }
      }
      case 'divider': return { html: '<p>─────</p>', plain: '─────' }
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul'
        return { html: '<' + tag + alignment + '>' + lines.map(line => '<li>' + line + '</li>').join('') + '</' + tag + '>', plain: raw.split('\n').map((line, index) => (block.ordered ? index + 1 + '. ' : '• ') + line).join('\n') }
      }
      default: {
        const tag = block.type === 'heading' ? 'h2' : block.type === 'quote' ? 'blockquote' : 'p'
        return { html: '<' + tag + alignment + '>' + (joined || '<br>') + '</' + tag + '>', plain: raw }
      }
    }
  })
  return { html: segments.map(segment => segment.html).join('\n'), plain: segments.map(segment => segment.plain).join('\n\n') }
}

export async function copyText(plain: string, html?: string): Promise<'rich' | 'plain' | 'manual'> {
  if (html && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      })])
      return 'rich'
    } catch { /* Try plain text on unsupported browsers. */ }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(plain)
      return 'plain'
    }
  } catch { /* Try the legacy clipboard fallback. */ }
  const field = document.createElement('textarea')
  field.value = plain
  field.style.cssText = 'position:fixed;left:-9999px;top:0'
  const previous = document.activeElement
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy') ? 'plain' : 'manual'
  } catch {
    return 'manual'
  } finally {
    field.remove()
    if (previous instanceof HTMLElement) previous.focus()
  }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  Object.assign(link, { href: url, download: name })
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export function postImages(post: Post, assets: Asset[]) {
  const catalog = new Map(assets.map(asset => [asset.id, asset]))
  return post.blocks.filter(block => block.type === 'image' && block.imageId).map((block, index) => ({
    block, order: index + 1, asset: catalog.get(block.imageId!),
  }))
}

export async function downloadImages(post: Post, assets: Asset[]) {
  const zip = new JSZip()
  for (const {order, asset} of postImages(post, assets)) {
    if (asset) {
      const name = asset.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      zip.file(String(order).padStart(3, '0') + '-' + name, asset.blob)
    }
  }
  download(await zip.generateAsync({ type: 'blob' }), 'bookdu-images.zip')
}
