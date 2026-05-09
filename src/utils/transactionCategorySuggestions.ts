import { Category, Transaction } from "../types";

const categoryKeywordMap: Record<string, string[]> = {
  food: ["food", "meal", "breakfast", "lunch", "dinner", "snack", "snacks", "grocery", "groceries", "cafe", "coffee", "restaurant", "bakery"],
  travel: ["travel", "trip", "taxi", "cab", "uber", "ola", "metro", "bus", "train", "flight", "ticket", "parking", "fuel", "petrol"],
  bills: ["bill", "bills", "rent", "electricity", "water", "gas", "internet", "wifi", "phone", "recharge", "subscription", "insurance", "utility"],
  shopping: ["shopping", "shop", "clothes", "clothing", "shoe", "shoes", "book", "books", "furniture", "electronics", "gifts", "gift", "appliance"],
  health: ["health", "medical", "medicine", "medicines", "pharmacy", "doctor", "clinic", "hospital", "dental", "dentist", "therapy", "vitamin", "vitamins", "gym"],
  misc: ["misc", "miscellaneous", "other", "general", "entertainment", "party", "hobby", "donation"],
};

const stopWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "from",
  "in",
  "of",
  "on",
  "the",
  "to",
  "with",
  "by",
  "my",
  "our",
  "your",
  "is",
  "was",
]);

const normalizeText = (value: string) => value.trim().toLowerCase();

const getKeywordsFromText = (value: string) =>
  normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !stopWords.has(token));

export const buildLearnedCategoryKeywords = (transactions: Transaction[]) => {
  const keywordsByCategory = new Map<number, string[]>();

  for (const transaction of transactions) {
    const noteKeywords = getKeywordsFromText(transaction.notes);
    if (noteKeywords.length === 0) {
      continue;
    }

    const currentKeywords = keywordsByCategory.get(transaction.categoryId) ?? [];
    keywordsByCategory.set(transaction.categoryId, [...currentKeywords, ...noteKeywords]);
  }

  const rankedKeywords = new Map<number, string[]>();

  for (const [categoryId, keywords] of keywordsByCategory.entries()) {
    const counts = keywords.reduce<Record<string, number>>((accumulator, keyword) => {
      accumulator[keyword] = (accumulator[keyword] ?? 0) + 1;
      return accumulator;
    }, {});

    rankedKeywords.set(
      categoryId,
      Object.entries(counts)
        .sort((left, right) => right[1] - left[1])
        .slice(0, 8)
        .map(([keyword]) => keyword),
    );
  }

  return rankedKeywords;
};

export const suggestCategoryIdFromNotes = (
  notes: string,
  categories: Category[],
  learnedKeywordsByCategory: Map<number, string[]>,
) => {
  const normalizedNotes = normalizeText(notes);
  if (!normalizedNotes) {
    return null;
  }

  const tokens = getKeywordsFromText(normalizedNotes);
  if (tokens.length === 0) {
    return null;
  }

  let bestMatch: { id: number; score: number } | null = null;

  for (const category of categories) {
    const normalizedName = normalizeText(category.name);
    const nameTokens = getKeywordsFromText(normalizedName);
    const configuredKeywords = categoryKeywordMap[normalizedName] ?? [];
    const learnedKeywords = learnedKeywordsByCategory.get(category.id) ?? [];
    const keywords = new Set([...nameTokens, ...configuredKeywords, ...learnedKeywords]);
    let score = 0;

    for (const keyword of keywords) {
      if (tokens.includes(keyword)) {
        score += learnedKeywords.includes(keyword) ? 3 : 2;
      } else if (normalizedNotes.includes(keyword)) {
        score += 1;
      }
    }

    if (score === 0) {
      continue;
    }

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { id: category.id, score };
    }
  }

  return bestMatch && bestMatch.score >= 2 ? bestMatch.id : null;
};
