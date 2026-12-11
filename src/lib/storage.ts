import { openDB, type DBSchema } from 'idb'
import { colors, newBlock, newPost, safeLink, statuses, uid, type Asset, type Block, type BlockType, type Post, type Run } from '../types/post'

interface StudioDB extends DBSchema {
  posts: {key: string; value: Post}
  assets: {key: string; value: Asset}
  settings: {key: string; value: boolean}
}
const db = openDB<StudioDB>('bookdu-studio', 1, { upgrade(database) {
  database.createObjectStore('posts', { keyPath: 'id' })
  database.createObjectStore('assets', { keyPath: 'id' })
  database.createObjectStore('settings')
} })
const bundled = import.meta.glob<unknown>('../../content/posts/*.json', { eager: true, import: 'default' })
const imageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/svg+xml', 'image/bmp', 'image/x-icon', 'image/vnd.microsoft.icon']

export function imageAsset(file: File): Asset {
  if (!imageTypes.includes(file.type)) throw new Error('지원되는 이미지 파일을 선택해 주세요.')
  return { id: uid(), name: file.name, blob: file }
}

export async function load() {
  const connection = await db
  for (const [path, source] of Object.entries(bundled)) {
    const slug = path.split('/').at(-1)!.replace(/\.json$/, '')
    const key = 'bundled:' + slug
    if (await connection.get('settings', key)) continue
    const records = await normalize(source)
    const [post] = records.posts
    if (!post || records.posts.length !== 1) throw new Error('콘텐츠 파일은 원고 한 편을 포함해야 합니다.')
    const tx = connection.transaction(['posts', 'assets', 'settings'], 'readwrite')
    if (!(await tx.objectStore('settings').get(key))) {
      await tx.objectStore('posts').put({...post, id: 'bundled-' + slug})
      for (const asset of records.assets) await tx.objectStore('assets').put(asset)
      await tx.objectStore('settings').put(true, key)
    }
    await tx.done
  }
  const tx = connection.transaction(['posts', 'assets'])
  const [posts, assets] = await Promise.all([tx.objectStore('posts').getAll(), tx.objectStore('assets').getAll()])
  await tx.done
  return { posts, assets }
}
export async function savePost(post: Post, assets: Asset[] = []) {
  const tx = (await db).transaction(['posts', 'assets'], 'readwrite')
  for (const asset of assets) await tx.objectStore('assets').put(asset)
  await tx.objectStore('posts').put(post)
  await tx.done
}
export async function deletePost(id: string) {
  await (await db).delete('posts', id)
}
function object(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {}
}
const string = (value: unknown) => typeof value === 'string' ? value : ''
const array = (value: unknown): unknown[] => Array.isArray(value) ? value : []
const types: BlockType[] = ['paragraph', 'heading', 'image', 'quote', 'divider', 'list']
function normalizeRun(input: unknown): Run {
  if (typeof input === 'string') return { text: input }
  const run = object(input)
  return { text: string(run.text), bold: run.bold === true, emphasis: run.emphasis === true,
    color: colors.find(color => color === run.color), href: safeLink(string(run.href)) }
}
function date(value: unknown, fallback: string) {
  const parsed = Date.parse(string(value))
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : fallback
}

async function normalize(input: unknown) {
  const root = object(input)
  const candidates = Array.isArray(input) ? input : Array.isArray(root.posts) ? root.posts : [input]
  const assets = new Map<string, Asset>()
  for (const candidate of array(root.assets)) {
    const item = object(candidate)
    const mime = string(item.mime)
    const key = string(item.id)
    if (!key || !imageTypes.includes(mime) || typeof item.data !== 'string') throw new Error('백업 이미지 형식이 올바르지 않습니다.')
    const bytes = Uint8Array.from(atob(item.data), char => char.charCodeAt(0))
    assets.set(key, { id: uid(), name: string(item.name) || 'image', blob: new Blob([bytes], {type: mime}) })
  }
  const posts: Post[] = []
  for (const candidate of candidates) {
    const item = object(candidate)
    if (typeof item.title !== 'string' || !Array.isArray(item.blocks)) throw new Error('제목과 blocks 배열이 있는 게시물 JSON을 선택해 주세요.')
    const post = newPost()
    post.title = item.title
    post.category = string(item.category).trim() || post.category
    post.sample = item.sample === true
    post.status = statuses.find(status => status === item.status) ?? post.status
    post.created = date(item.created, post.created)
    post.updated = date(item.updated, post.updated)
    post.tags = [...new Set(array(item.tags).map(tag => string(tag).trim()).filter(Boolean))]
    post.blocks = []
    for (const candidateBlock of item.blocks) {
      const raw = object(candidateBlock)
      const type = types.find(type => type === raw.type) ?? 'paragraph'
      const block: Block = newBlock(type)
      block.align = raw.align === 'center' || raw.align === 'right' ? raw.align : 'left'
      block.lines = Array.isArray(raw.lines) ? raw.lines.map(line => array(line).map(normalizeRun)) : string(raw.text).split('\n').map(text => [{text}])
      if (!block.lines.length) block.lines = [[]]
      if (type === 'list') block.ordered = raw.ordered === true
      if (type === 'image') {
        block.caption = string(raw.caption)
        block.width = typeof raw.width === 'number' ? Math.min(100, Math.max(25, raw.width)) : 100
        const ref = string(raw.src)
        if (ref && !assets.has(ref)) {
          if (!/^\/?images\/[\p{L}\p{N}_. /-]+$/u.test(ref) || ref.split('/').some(part => part === '..' || part === '.')) throw new Error('이미지 참조는 public/images/ 아래 파일이어야 합니다.')
          const url = import.meta.env.BASE_URL + ref.replace(/^\//, '').split('/').map(encodeURIComponent).join('/')
          const response = await fetch(url)
          const blob = await response.blob()
          if (!response.ok || !imageTypes.includes(blob.type)) throw new Error('이미지 파일을 불러올 수 없습니다 · ' + ref)
          assets.set(ref, { id: uid(), name: ref.split('/').at(-1)!, blob })
        }
        const asset = assets.get(ref || string(raw.imageId))
        if (!asset && (ref || raw.imageId)) throw new Error('게시물이 참조하는 이미지가 백업에 없습니다.')
        block.imageId = asset?.id
      }
      post.blocks.push(block)
    }
    posts.push(post)
  }
  return { posts, assets: [...assets.values()] }
}

export async function importRecords(input: unknown) {
  const records = await normalize(input)
  const tx = (await db).transaction(['posts', 'assets'], 'readwrite')
  for (const post of records.posts) await tx.objectStore('posts').put(post)
  for (const asset of records.assets) await tx.objectStore('assets').put(asset)
  await tx.done
  return records
}

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
export async function backup(posts: Post[], assets: Asset[]) {
  const used = new Set(posts.flatMap(post => post.blocks.map(block => block.imageId)))
  return {
    version: 1, posts,
    assets: await Promise.all(assets.filter(asset => used.has(asset.id)).map(async asset => ({
      id: asset.id, name: asset.name, mime: asset.blob.type, data: await base64(asset.blob),
    }))),
  }
}
