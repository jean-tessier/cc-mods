const clamp = (n: number) => Math.min(255, Math.max(1, n))

// R13: fill the pane's width; terminal cells are ~1:2, so rows are half the aspect.
export function fitPicture(bodyColumns: number, width: number, height: number): { columns: number; rows: number } {
  const columns = clamp(bodyColumns)
  return { columns, rows: clamp(Math.round((columns * height) / width / 2)) }
}
