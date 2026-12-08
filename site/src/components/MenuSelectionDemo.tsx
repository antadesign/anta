import { useState } from 'preact/hooks'
import { Button, Menu, MenuGroup, MenuItem } from '@antadesign/anta'

const selectedTone = { tone: 'brand', toneScope: 'selected' } as const

export default function MenuSelectionDemo() {
  const [sort, setSort] = useState('Relevance')
  const [layout, setLayout] = useState('List')
  const [density, setDensity] = useState('Comfortable')
  const [archived, setArchived] = useState(true)
  const [notifications, setNotifications] = useState(true)

  const groups = [
    { label: 'Sort by', indicator: undefined, options: ['Relevance', 'Newest'], value: sort, setValue: setSort },
    { label: 'Layout', indicator: 'radio', options: ['List', 'Grid'], value: layout, setValue: setLayout },
    { label: 'Density', indicator: 'check', options: ['Comfortable', 'Compact'], value: density, setValue: setDensity },
  ] as const

  return (
    <>
      <Button>Display settings</Button>
      <Menu>
        {groups.map(({ label, indicator, options, value, setValue }) => (
          <MenuGroup key={label} label={label} data-menu-open="">
            {options.map((option) => (
              <MenuItem
                key={option}
                {...selectedTone}
                label={option}
                selectionIndicator={indicator}
                selected={value === option}
                onSelect={() => setValue(option)}
              />
            ))}
          </MenuGroup>
        ))}
        <MenuGroup label="Options" data-menu-open="">
          <MenuItem
            {...selectedTone}
            selectionIndicator="checkbox"
            label="Show archived"
            selected={archived}
            onSelect={() => setArchived((value) => !value)}
          />
          <MenuItem
            {...selectedTone}
            selectionIndicator="switch"
            label="Notifications"
            selected={notifications}
            onSelect={() => setNotifications((value) => !value)}
          />
        </MenuGroup>
      </Menu>
    </>
  )
}
