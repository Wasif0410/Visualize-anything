'use client'
import { useEffect, useState } from 'react'
import supabase from '@/lib/supabase'

type Product = { id: string; name: string; image: string; price: { amount: number }[] }

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    fetch('/api/products').then((r) => r.json()).then(setProducts)
  }, [])

  async function buy(priceId: string) {
    await supabase.from('events').insert({ type: 'buy_click', priceId })
    const res = await fetch('/api/checkout', { method: 'POST', body: JSON.stringify({ items: [{ priceId, qty: 1 }] }) })
    window.location.href = (await res.json()).url
  }

  return (
    <main>
      <h1>Products</h1>
      {products.map((p) => (
        <article key={p.id}>
          <img src={p.image} alt="" />
          <h2>{p.name}</h2>
          <button onClick={() => buy(p.id)}>Buy</button>
        </article>
      ))}
    </main>
  )
}
