import { useState } from 'react'
import { Card, Button, Field, inputCls } from '../components/ui'

type Product = { id: number; name: string; price: number }

const seed: Product[] = [
  { id: 1, name: 'Wireless Mouse', price: 29 },
  { id: 2, name: 'Mechanical Keyboard', price: 89 },
  { id: 3, name: 'USB-C Hub', price: 45 },
  { id: 4, name: 'HD Webcam', price: 59 },
]

// Intentional bugs:
// 1. Delete removes index-1 (the previous product) instead of the clicked one.
// 2. Search only matches lowercase; uppercase queries return nothing.
// 3. Edit sometimes seeds the form from the previous product (stale closure).
export function ProductManagement() {
  const [products, setProducts] = useState<Product[]>(seed)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [nextId, setNextId] = useState(5)
  const [lastEditedId, setLastEditedId] = useState<number | null>(null)

  const visible = query ? products.filter((p) => p.name.includes(query)) : products

  const startEdit = (p: Product) => {
    // BUG: shows the previously edited product when one was edited before
    const stale = lastEditedId !== null && lastEditedId !== p.id ? products.find((x) => x.id === lastEditedId) : null
    const src = stale ?? p
    setEditing(p)
    setName(src.name)
    setPrice(String(src.price))
    setLastEditedId(p.id)
  }

  const submit = () => {
    const trimmed = name.trim()
    const value = Number(price)
    if (!trimmed || !Number.isFinite(value)) return
    if (editing) {
      setProducts((list) => list.map((p) => (p.id === editing.id ? { ...p, name: trimmed, price: value } : p)))
      setEditing(null)
    } else {
      setProducts((list) => [...list, { id: nextId, name: trimmed, price: value }])
      setNextId(nextId + 1)
    }
    setName('')
    setPrice('')
  }

  const remove = (index: number) => {
    // BUG: removes the wrong product (previous row, or last row for index 0)
    const wrong = index === 0 ? products.length - 1 : index - 1
    setProducts((list) => list.filter((_, i) => i !== wrong))
  }

  return (
    <Card title="Product Management" badge="Intentional bugs">
      <div className="mb-3 flex flex-wrap gap-2">
        <input
          className={`${inputCls} flex-1`}
          placeholder="Search products…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
        <Field label={editing ? `Editing #${editing.id}` : 'New product'}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        </Field>
        <Field label="Price">
          <input className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" />
        </Field>
        <div className="flex gap-2">
          <Button onClick={submit}>{editing ? 'Update' : 'Add'}</Button>
          {editing && (
            <Button variant="secondary" onClick={() => { setEditing(null); setName(''); setPrice('') }}>
              Cancel
            </Button>
          )}
        </div>
      </div>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {visible.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
            <span className="text-slate-800">
              {p.name} <span className="text-slate-400">· ${p.price}</span>
            </span>
            <span className="flex gap-2">
              <Button variant="secondary" onClick={() => startEdit(p)}>Edit</Button>
              <Button variant="danger" onClick={() => remove(products.indexOf(p))}>Delete</Button>
            </span>
          </li>
        ))}
        {visible.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-500">No products found.</li>}
      </ul>
    </Card>
  )
}
