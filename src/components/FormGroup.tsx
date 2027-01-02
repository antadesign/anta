import type { BaseProps } from '../general_types'

/** Layout for a group of fields. */
export interface FormGroupProps extends BaseProps {
  /** Equal column count or space-separated track spans, such as "2 1 1".
   * @defaultValue 1 */
  cols?: string
  /** Places field labels above their controls or at the inline start.
   * @defaultValue top */
  labelPosition?: 'top' | 'start'
  /** Allows tracks to wrap as the group's width decreases.
   * @defaultValue auto */
  wrap?: 'auto' | 'never'
}

/** Aligns fields within the available space. Nest a group to give one row its own columns. */
export const FormGroup = ({ cols, labelPosition, wrap, className, children, ...rest }: FormGroupProps) => (
  <a-form-group cols={cols} label-position={labelPosition} wrap={wrap} class={className} {...rest}>
    {children}
  </a-form-group>
)
