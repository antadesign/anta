import { Tree, type TreeItemWithId, type TreeProps } from '../src/index'

interface FileEntry {
  name: string
  children?: readonly FileEntry[]
}

interface File {
  name: string
}

declare const files: readonly FileEntry[]
declare const leaves: readonly File[]
declare const renderLabel: ((item: TreeItemWithId) => string) | undefined

void <Tree items={files} renderLabel={(file, state) => `${file.id.toUpperCase()} ${file.name} (${state.depth})`} />
void <Tree items={files} renderLabel={file => file.name} renderIndicator={file => file.name} />
void <Tree items={[{ name: 'src', children: [{ name: 'index.ts' }] }, { name: 'README.md' }]} renderLabel={file => file.name} />
void <Tree items={leaves} renderLabel={file => file.name} />
void <Tree items={[{ label: 'src', children: [{ label: <em>index.ts</em> }] }]} actionsPlacement="start" />
void <Tree items={[{ label: 'src' }]} renderLabel={(item: TreeItemWithId) => item.label} />
void <Tree items={[{ label: 'src' }]} renderLabel={renderLabel} />
void <Tree items={[{ label: 'src' }]} renderIndicator={item => item.id} />
void <Tree items={[{ label: 'src' }]} size="large" round={0} />
void <Tree items={files} renderLabel={file => file.name} size="small" round="0.5rem" />
void <a-tree actions-placement="end" size="medium" round />

declare const props: TreeProps<FileEntry>
void <Tree {...props} />

// @ts-expect-error Items need a label when there is no renderer.
void <Tree items={files} />
// @ts-expect-error An optional renderer can't supply the missing labels.
void <Tree items={files} renderLabel={renderLabel} />
// @ts-expect-error The label requirement applies to descendants too.
void <Tree items={[{ label: 'src', children: [{ name: 'index.ts' }] }]} />
// @ts-expect-error The callback only has fields from the supplied data and Tree.
void <Tree items={files} renderLabel={file => file.missing} />
// @ts-expect-error Child items must be passed in an array.
void <Tree items={[{ name: 'src', children: 'index.ts' }]} renderLabel={file => file.name} />
// @ts-expect-error Actions go either after the label or at the end of the row.
void <Tree items={[{ label: 'src' }]} actionsPlacement="center" />
// @ts-expect-error Tree sizes use Anta's three named sizes.
void <Tree items={[{ label: 'src' }]} size="compact" />
// @ts-expect-error Search controls are rendered beside the tree.
void <Tree items={[{ label: 'src' }]} toolbar={<div />} />
