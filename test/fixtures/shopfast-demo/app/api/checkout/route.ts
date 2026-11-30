import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

// POST /api/checkout: starts a Stripe payment for the items in the cart.
export async function POST(req: Request) {
  const { items } = await req.json()
  const line_items = items.map((i: { priceId: string; qty: number }) => ({ price: i.priceId, quantity: i.qty }))

  const session = await stripe.checkout.sessions.create({ line_items, mode: 'payment' })
  return Response.json({ url: session.url })
}
