import type { TreeItem, TreeItemWithId } from './components/Tree'

export type TreeNode<Item extends TreeItem = TreeItemWithId> = {
  item: Item
  children?: TreeNode<Item>[]
}

function generatedId(label: TreeItem['label'], index: number, parentId: string | undefined, used: Set<string>): string {
  // Escape path separators and suffix markers in authored labels.
  const segment = typeof label === 'string' && label.length
    ? label.replaceAll('%', '%25').replaceAll('/', '%2F').replaceAll('~', '%7E')
    : `~${index + 1}`
  const path = parentId === undefined ? segment : `${parentId}/${segment}`
  let id = path
  for (let n = 2; used.has(id); n++) id = `${path}~${n}`
  used.add(id)
  return id
}

/** Resolves the same item IDs for rendering and search. @internal */
export function resolveTreeItems(items: readonly TreeItem[]): TreeNode[] {
  const used = new Set<string>()
  // Reserve explicit IDs throughout the tree before generating any. Read each
  // children list once so both passes use the same data.
  const collect = (source: TreeItem): TreeNode<TreeItem> => {
    if (source.id != null) {
      used.add(source.id)
      return { item: source, children: source.children?.map(collect) }
    }
    const { children, ...item } = source
    return { item: { ...item, children }, children: children?.map(collect) }
  }
  const resolve = (nodes: TreeNode<TreeItem>[], parentId?: string): TreeNode[] => nodes.map(({ item, children }, index) => {
    const identified = item.id == null
      ? { ...item, id: generatedId(item.label, index, parentId, used) }
      : item as TreeItemWithId
    return { item: identified, children: children && resolve(children, identified.id) }
  })
  return resolve(items.map(collect))
}
