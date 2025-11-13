import { z } from "zod";

export const addressRequest = z.object({
    address: z.string(),
});

export type AddressRequest = z.infer<typeof addressRequest>;