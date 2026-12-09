import type { TreeData } from './components/Tree'

export type TreeNode<Item extends TreeData = TreeData & { id: string }> = {
  item: Item
  children?: TreeNode<Item>[]
}

function generatedId(label: TreeData['label'], index: number, parentId: string | undefined, used: Set<string>): string {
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
export function resolveTreeItems<Item extends TreeData & { children?: readonly Item[] }>(
  items: readonly Item[],
): TreeNode<Item & { id: string }>[] {
  const used = new Set<string>()
  // Reserve explicit IDs throughout the tree before generating any. Read each
  // children list once so both passes use the same data.
  const collect = (source: Item): TreeNode<Item> => {
    if (source.id != null) {
      used.add(source.id)
      const children: readonly Item[] | undefined = source.children
      return { item: source, children: children?.map(collect) }
    }
    const { children, ...item } = source
    const descendants: readonly Item[] | undefined = children
    return { item: { ...item, children } as Item, children: descendants?.map(collect) }
  }
  const resolve = (nodes: TreeNode<Item>[], parentId?: string): TreeNode<Item & { id: string }>[] => nodes.map(({ item, children }, index) => {
    const identified = item.id == null
      ? { ...item, id: generatedId(item.label, index, parentId, used) }
      : item as Item & { id: string }
    return { item: identified, children: children && resolve(children, identified.id) }
  })
  return resolve(items.map(collect))
}
