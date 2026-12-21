import type { TooltipOptions } from '../types'
import { validate_non_negative } from './validate'

export const DEFAULT_TOOLTIP_OPTIONS: Readonly<Required<TooltipOptions>> = {
    interactive: false,
    follow: true,
    delay: 10,
    placement: 'bottom',
}

/** Resolve shared bubble behavior without changing tooltip content callbacks. */
export function resolve_tooltip_options(options: TooltipOptions | undefined): Required<TooltipOptions> {
    if (options !== undefined && (options === null || typeof options !== 'object' || Array.isArray(options))) {
        throw new Error('plot: tooltip_options must be an object')
    }

    for (const key of ['interactive', 'follow'] as const) {
        if (options?.[key] !== undefined && typeof options[key] !== 'boolean') {
            throw new Error(`plot: tooltip_options.${key} must be a boolean`)
        }
    }

    const placement = options?.placement ?? DEFAULT_TOOLTIP_OPTIONS.placement
    if (options?.placement !== undefined && !['top', 'bottom', 'left', 'right'].includes(options.placement)) {
        throw new Error('plot: tooltip_options.placement must be top, bottom, left, or right')
    }

    const delay = options?.delay === undefined ? DEFAULT_TOOLTIP_OPTIONS.delay : validate_non_negative(options.delay, 'plot: tooltip_options.delay')

    return {
        interactive: options?.interactive ?? DEFAULT_TOOLTIP_OPTIONS.interactive,
        follow: options?.follow ?? DEFAULT_TOOLTIP_OPTIONS.follow,
        delay,
        placement,
    }
}
