import type { Canvas } from './canvas'

export const SVG_MAX = 131072 // the engine's cap on an Svg source

const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`

// R31: the canvas as SVG markup, one path per colour of its row runs, `scale` CSS px a pixel;
// undefined when that would pass SVG_MAX.
export function svgSource(canvas: Canvas, scale: number): string | undefined {
  const { width: w, height: h } = canvas
  const runs = new Map<number, string>()
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w;) {
      const rgb = canvas.pixel(x, y)
      let end = x + 1
      while (end < w && canvas.pixel(end, y) === rgb) end++
      runs.set(rgb, `${runs.get(rgb) ?? ''}M${x} ${y}h${end - x}v1h-${end - x}z`)
      x = end
    }
  }
  let paths = ''
  for (const [rgb, d] of runs) paths += `<path fill="${hex(rgb)}" d="${d}"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges">${paths}</svg>`
  return svg.length <= SVG_MAX ? svg : undefined
}
