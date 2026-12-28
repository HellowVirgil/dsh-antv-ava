import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The package root is a host stub. DSH supplies CodeBlock through its browser loader.
vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}))

vi.mock('../src/client/AvaBlock.tsx', () => ({
  AvaBlock: ({ source }: { source: string }) => <div data-testid="ava">{source}</div>,
}))

import { apply, AvaLayer } from '../src/client/index.tsx'
import { renderAvaFence } from '../src/client/fence-render.tsx'

afterEach(cleanup)

const VALID = `ava
language zh-CN
chart
  vis column
  data
    - category A
      value 10
    - category B
      value 20
  title 对比`

describe('registry fence renderer', () => {
  it('renders a valid settled fence', () => {
    render(<>{renderAvaFence(VALID, 'k1', { source: { id: 's1', order: [1, 0, 0] } })}</>)
    expect(screen.getByTestId('ava').textContent).toContain('category A')
  })

  it('keeps invalid source visible and explains the problem', () => {
    render(<>{renderAvaFence('not ava', 'k2', { source: { id: 's2', order: [2, 0, 0] } })}</>)
    expect(screen.getByRole('alert').textContent).toContain('第一行')
    expect(document.body.textContent).toContain('not ava')
  })

  it('rejects executable markup before mounting the renderer', () => {
    render(<>{renderAvaFence(VALID.replace('title 对比', 'title <script>alert(1)</script>'), 'k3', { source: { id: 's3', order: [3, 0, 0] } })}</>)
    expect(screen.queryByTestId('ava')).toBeNull()
    expect(screen.getByRole('alert').textContent).toContain('HTML/SVG')
  })
})

describe('DSH 0.4 native markdown fence', () => {
  it('registers the language layer and disposes it with the slot', () => {
    const dispose = vi.fn()
    const register = vi.fn(() => dispose)
    const slots = { inject: (_: string, mount: () => () => void) => mount(), register }
    const stop = apply({ slots } as unknown as Parameters<typeof apply>[0])
    expect(register).toHaveBeenCalledWith(expect.objectContaining({
      key: 'ava', name: 'conversation.chat.markdown.fence',
    }), AvaLayer)
    stop()
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('keeps incomplete streamed source visible and renders the settled fence', () => {
    const view = render(<AvaLayer lang="ava" code="" streaming>pending</AvaLayer>)
    expect(screen.getByText('pending')).toBeDefined()
    view.rerender(<AvaLayer lang="ava" code={VALID} streaming={false} />)
    expect(screen.getByTestId('ava').textContent).toContain(VALID)
  })
})
