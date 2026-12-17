import { z } from "zod";
import { validBirthday } from "@/lib/customer";
import { normalizePhone, personNameSchema, phoneSchema } from "@/lib/validation";

export const profileSchema = z.object({
  firstName: personNameSchema,
  lastName: personNameSchema,
  phone: z.string().trim().max(32).optional().default(""),
  birthday: z.string().trim().max(10).optional().default(""),
});

/** Telefono e data di nascita facoltativi: vuoti oppure validi. */
export function cleanOptional(input: { phone: string; birthday: string }) {
  if (input.phone && !phoneSchema.safeParse(input.phone).success) return { error: "Numero di telefono non valido." } as const;
  if (input.birthday && !validBirthday(input.birthday)) return { error: "Data di nascita non valida." } as const;
  return { phone: input.phone ? normalizePhone(input.phone) : "", birthday: input.birthday || null } as const;
}
