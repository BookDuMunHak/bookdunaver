export const statuses = ['초안', '검토 중', '게시 준비 완료', '발행 완료'] as const
export const categories = ['일상', '책과 독서', '테크', '에세이'] as const
export const colors = ['#26312b', '#147453', '#a52c38', '#194ba6'] as const
export type BlockType = 'paragraph' | 'heading' | 'image' | 'quote' | 'divider' | 'list'
export type Align = 'left' | 'center' | 'right'
export interface Run { text: string; bold?: boolean; emphasis?: boolean; color?: string; href?: string }
export interface Block {
  id: string
  type: BlockType
  align: Align
  lines: Run[][]
  ordered?: boolean
  imageId?: string
  caption?: string
  width?: number
}
export interface Post {
  id: string
  title: string
  category: string
  status: typeof statuses[number]
  created: string
  updated: string
  tags: string[]
  blocks: Block[]
  sample?: boolean
}
export interface Asset { id: string; name: string; blob: Blob }
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
export const newBlock = (type: BlockType): Block => ({ id: uid(), type, align: 'left', lines: [[]] })
export function newPost(): Post {
  const now = new Date().toISOString()
  return { id: uid(), title: '', category: '일상', status: '초안', created: now, updated: now, tags: [], blocks: [newBlock('paragraph')] }
}
export function safeLink(input?: string) {
  if (!input) return undefined
  try {
    const url = new URL(input)
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return url.href
  } catch { return undefined }
}
export const blockText = (block: Block) => block.lines.map(line => line.map(run => run.text).join('')).join('\n')
