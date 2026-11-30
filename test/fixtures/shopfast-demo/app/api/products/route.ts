import { db } from '@/lib/db'

// GET /api/products: the product list with prices, for the products page.
export async function GET() {
  const { data: products } = await db.from('products').select('id, name, image')

  for (const p of products) {
    p.price = await db.from('prices').select().eq('product_id', p.id)
  }

  return Response.json(products)
}
