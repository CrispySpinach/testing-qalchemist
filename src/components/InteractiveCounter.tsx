import { useState } from 'react'
import { Card, Button } from '../components/ui'

// Intentional bugs:
// 1. Increment occasionally adds 2 (every 3rd click).
// 2. Reset does not update the displayed value until another action redraws it.
export function InteractiveCounter() {
  const [count, setCount] = useState(0)
  const [display, setDisplay] = useState(0)
  const [clicks, setClicks] = useState(0)

  const change = (delta: number) => {
    setCount((c) => c + delta)
    setDisplay((d) => d + delta)
  }

  const increment = () => {
    const n = clicks + 1
    setClicks(n)
    const delta = n % 3 === 0 ? 2 : 1 // BUG: skips a number every 3rd click
    setCount((c) => c + delta)
    setDisplay((d) => d + delta)
  }

  const reset = () => {
    setCount(0) // BUG: display value is left untouched
  }

  return (
    <Card title="Interactive Counter" badge="Intentional bugs">
      <div className="flex items-center gap-4">
        <span data-testid="counter-display" className="min-w-16 text-center text-3xl font-semibold tabular-nums text-slate-900">
          {display}
        </span>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => change(-1)}>Decrement</Button>
          <Button onClick={increment}>Increment</Button>
          <Button variant="secondary" onClick={reset}>Reset</Button>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">Internal value: {count}</p>
    </Card>
  )
}
