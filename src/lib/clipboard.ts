// The copy for where there is no clipboard, or it refuses. The text is selected only for the
// length of the call, so a false answer leaves nothing selected: whoever asked can say that the
// copy failed and nothing more.
export function copyBySelection(text: string): boolean {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(ta)
  return ok
}

export const COPY_FAILED = 'Could not copy. Select the value and copy it by hand.'
