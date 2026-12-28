/** DSH browser entry: use the chat markdown slot on DSH 0.4. */
import type { Context } from '@deepseek-ai/cordis'
import type { MarkdownDelegateFenceInfo } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ReactNode } from 'react'
import { installDomFenceRenderer } from './dom-fence.tsx'
import { renderAvaFence, renderAvaFenceNode, type AvaFenceContext } from './fence-render.tsx'
import { ensureAvaStyles } from './styles.ts'

const slot = 'conversation.chat.markdown.fence'
type FenceProps = MarkdownDelegateFenceInfo & { children?: ReactNode }
interface FenceSlots {
  inject(name: typeof slot, mount: () => () => void): () => void
  register(options: { name: typeof slot; key: string; id: string }, layer: (props: FenceProps) => ReactNode): () => void
}

export const inject = ['slots']

export function AvaLayer({ code, streaming, children }: FenceProps): ReactNode {
  return renderAvaFenceNode(code, 'ava', !streaming) ?? children
}

export function apply(ctx: Context): () => void {
  ensureAvaStyles()
  const { slots } = ctx as Context & { slots?: FenceSlots }
  if (!slots?.inject || !slots.register) return installDomFenceRenderer()
  return slots.inject(slot, () => {
    const dispose = slots.register({ name: slot, key: 'ava', id: 'dsh-antv-ava/fence/ava' }, AvaLayer)
    console.info('[dsh-antv-ava] native fence slot active')
    return dispose
  })
}

export { renderAvaFence }
export type { AvaFenceContext }
