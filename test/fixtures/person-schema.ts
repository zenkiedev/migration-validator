import { z } from 'zod';

export default z.object({
  name: z.string().min(1),
  email: z.email(),
  age: z.coerce.number().int().nonnegative(),
});
