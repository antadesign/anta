import { DEFAULT_TOOLTIP_OPTIONS } from '../core/template/tooltip'
import type { TooltipOptions } from '../core/types'
import type { ATooltipElement } from '@antadesign/anta/elements/a-tooltip'
import type { APlotSurfaceElement } from './plot_surface'
export { size_host, get_canvas_context } from './surface_support'

export type BrowserView = {
    root: APlotSurfaceElement
    canvas: HTMLCanvasElement
    capture: HTMLElement
    highlight: HTMLCanvasElement
    tooltip: ATooltipElement
}

// Tooltip DOM belongs to the standalone host, independently of the shared surface.
export function create_browser_view(doc: Document): BrowserView {
    const root = doc.createElement('a-plot-surface') as APlotSurfaceElement
    const { canvas, highlight, capture } = root
    const tooltip = doc.createElement('a-tooltip') as ATooltipElement
    tooltip.className = 'plot-tooltip'
    apply_tooltip_options(tooltip, DEFAULT_TOOLTIP_OPTIONS)
    capture.append(tooltip)
    return { root, canvas, highlight, capture, tooltip }
}

export function apply_tooltip_options(tooltip: ATooltipElement, options: Required<TooltipOptions>): void {
    tooltip.toggleAttribute('interactive', options.interactive)
    tooltip.toggleAttribute('follow', options.follow)
    tooltip.setAttribute('delay', String(options.delay))
    tooltip.setAttribute('placement', options.placement)
}
