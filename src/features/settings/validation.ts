import { z } from "zod";

export const verwaltungSchema = z.object({
  name: z.string().trim().min(2, "Bitte einen Namen mit mindestens 2 Zeichen eingeben.").max(120),
});

export const staffSchema = z.object({
  name: z.string().trim().min(2, "Bitte einen Namen mit mindestens 2 Zeichen eingeben.").max(80),
  rolle: z.string().trim().max(80).default(""),
});

export const RESET_WORD = "LÖSCHEN";
