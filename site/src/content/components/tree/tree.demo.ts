export default `import { Icon, Menu, MenuItem, Tree } from '@antadesign/anta'

function Demo() {
  const file = label => ({ label, indicator: <Icon shape="file" /> })
  const items = [
    {
      label: 'src',
      actions: [{ icon: 'more', label: 'More actions', opensMenu: true }],
      children: [
        file('index.ts'),
        { label: 'ledger', children: [file('transfer.ts'), file('balance.ts')] },
        { label: 'fixtures', children: [] },
      ],
    },
    { label: 'workload', children: [file('driver.ts')] },
    file('README.md'),
  ]
  return (
    <>
      <Tree
        aria-label="Project files"
        items={items}
        defaultOpen={['src/ledger']}
        indicator={{ closed: <Icon shape="folder-close" />, open: <Icon shape="folder-open" /> }}
      />
      <Menu context>
        <MenuItem label="Rename" />
        <MenuItem label="Delete" tone="critical" />
      </Menu>
    </>
  )
}
`
