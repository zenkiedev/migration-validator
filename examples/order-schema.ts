import { z } from 'zod';

export default z.object({
  orderId: z.string().regex(/^ORD-\d{4}$/, 'Expected an order id like ORD-0001'),
  customerId: z.number().int().positive(),
  currency: z.enum(['BRL', 'EUR', 'USD']),
  status: z.enum(['pending', 'paid', 'shipped', 'cancelled']),
  total: z.number().nonnegative(),
  items: z
    .array(
      z.object({
        sku: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});
