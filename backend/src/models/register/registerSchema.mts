import { z } from 'zod';

export const registerSchema = z.object({
    username: z.string().min(4, "Username must be at least 4 characters"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    email: z.email("Invalid email address")
})

export type RegisterInput = z.infer<typeof registerSchema>;

