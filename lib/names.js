/* Natton's Lab: player names. Letters, numbers and spaces, at most 12.
   Rude names (English word list from the `obscenity` package, plus the Hindi slang below) and
   names the admin has blocked become "Scientist", so a kid is never stuck at the name box. */
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";

/* Real names that contain a rude-looking piece (Harshit, Shital, Anal, Dickson …) must never be blocked:
   being told your own name is rude is the worst thing that can happen at the name box. Add more here. */
const SAFE_NAMES = [
  "harshit", "harshita", "dikshit", "dikshita", "akshit", "akshita", "ashit", "ashita", "rashit", "rashita", "nishit", "nishita",
  "rishit", "rishita", "ishit", "ishita", "lakshit", "lakshita", "darshit", "darshita", "parikshit", "kshitij", "shitij", "shital",
  "shitanshu", "shitala", "anal", "anala", "analya", "anush", "anusha", "anusree", "anushree", "assam", "assia", "assim", "hassan",
  "dickson", "dickens", "dickinson", "hancock", "sexton", "cockburn", "babcock",
];
const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers, whitelistedTerms: SAFE_NAMES });

/* EXTRA_ANYWHERE: blocked anywhere in the name (long words only, so names like Kshitij stay safe).
   EXTRA_WORDS: blocked only as a whole word. Add more here. */
const EXTRA_ANYWHERE = ["chutiya", "chutia", "bhosdi", "madarchod", "behenchod", "bhenchod", "harami"];
const EXTRA_WORDS = ["lund", "loda", "lavda", "randi", "gandu", "kamina", "kutta", "saala", "gaand", "idiot", "stupid", "nazi"];

export const FALLBACK = "Scientist";

export function tidy(raw) {
  const n = String(raw ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 12).trim();
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : "";
}

/* blocked names match ignoring case, spaces, dots, dashes and apostrophes ("L.u c-ky" = "lucky") */
export const nameKey = n => n.toLowerCase().replace(/[\s.'-]+/g, "");

export function isRude(n) {
  const low = n.toLowerCase(), squashed = low.replace(/[^a-z]/g, "");
  if (SAFE_NAMES.includes(squashed)) return false;
  return matcher.hasMatch(n) || (squashed !== low && matcher.hasMatch(squashed))      // "f u c k", "f.u.c.k"
    || EXTRA_ANYWHERE.some(w => squashed.includes(w)) || low.split(/[^a-z]+/).some(w => EXTRA_WORDS.includes(w));
}

/* returns the name to show on the board */
export async function cleanName(raw, isBlocked) {
  const n = tidy(raw);
  if (!n || isRude(n)) return FALLBACK;
  if (isBlocked && (await isBlocked(nameKey(n)))) return FALLBACK;
  return n;
}
