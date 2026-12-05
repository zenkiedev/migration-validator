import { z } from 'zod';

export default z.object({
  id: z.coerce.number().int().positive(),
  fullName: z.string().trim().min(1),
  email: z.email(),
  country: z.string().regex(/^[A-Z]{2}$/, 'Expected a two-letter uppercase country code'),
  signupDate: z.iso.date(),
});
