import type { RequestHandler } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { sendError, sendSuccess } from '../../utils/response.js';
import { getAvailableAssistantPackages, type AssistantPackage } from './ai.service.js';

const modelOutputSchema = z.object({
  reply: z.string().trim().min(1).max(2000),
  recommendedPackageIds: z.array(z.string()).max(5),
}).strict();

function readGuestCount(text: string): number | undefined {
  const matches = [...text.matchAll(/\b(\d{1,5})\s*(?:guests?|people|persons?|attendees|pax)\b/gi)];
  const count = Number(matches.at(-1)?.[1]);
  return Number.isSafeInteger(count) && count > 0 ? count : undefined;
}

function readBudget(text: string): { amountMinor: number; currency?: string } | undefined {
  const matches = [...text.matchAll(/\b(?:budget|under|below|within|up to|maximum|max|around)\b[^\d]{0,24}(?:(BDT|USD|EUR|GBP|CAD|AUD|TK)\s*|৳\s*|\$\s*)?([\d,]+(?:\.\d{1,2})?)\s*(k)?/gi)];
  const match = matches.at(-1);
  if (!match?.[2]) return undefined;
  const amount = Number(match[2].replaceAll(',', '')) * (match[3] ? 1000 : 1);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return undefined;
  const nearbyText = text.slice(Math.max(0, (match.index ?? 0) - 20), (match.index ?? 0) + match[0].length + 20);
  const currencyToken = (match[1] ?? nearbyText.match(/\b(BDT|USD|EUR|GBP|CAD|AUD|TK)\b/i)?.[1])?.toUpperCase();
  const currency = currencyToken === 'TK' || nearbyText.includes('৳') ? 'BDT' : currencyToken ?? (nearbyText.includes('$') ? 'USD' : undefined);
  return { amountMinor: Math.round(amount * 100), currency };
}

function packageEstimate(item: AssistantPackage, guestCount?: number) {
  if (!guestCount || guestCount < item.capacity.minGuests || guestCount > item.capacity.maxGuests) return null;
  if (!item.pricingType) return null;
  // Match booking.service.ts: FIXED is one base price; PER_PERSON multiplies by guests.
  return item.pricingType === 'FIXED' ? item.basePriceMinor : item.basePriceMinor * guestCount;
}

function recommendationIntent(text: string): boolean {
  return /\b(package|cater(?:ing)?|menu|recommend(?:ation)?|suggest(?:ion)?|vegetarian|vegan|budget|price|cost|food)\b/i.test(text);
}

function recommendationReason(item: AssistantPackage, guestCount: number | undefined, budget: { amountMinor: number; currency?: string } | undefined, transcript: string): string {
  const reasons: string[] = [];
  if (guestCount) reasons.push(`The requested ${guestCount} guests fit its listed capacity of ${item.capacity.minGuests}–${item.capacity.maxGuests}.`);
  if (budget && guestCount && packageEstimate(item, guestCount) !== null) reasons.push('Its database-based estimated total fits the budget you shared.');

  const packageText = [item.name, item.categoryName, item.summary, item.description ?? '', ...item.tags, ...item.menus.flatMap((menu) => [menu.title, ...menu.items.map((food) => `${food.name} ${food.description ?? ''}`)])].join(' ').toLowerCase();
  const requestText = transcript.toLowerCase();
  const preferenceTerms: Array<{ label: string; terms: string[] }> = [
    { label: 'vegetarian', terms: ['vegetarian', 'veggie', 'vegetable'] },
    { label: 'vegan', terms: ['vegan', 'plant-based', 'plant based'] },
    { label: 'seafood', terms: ['seafood', 'fish', 'prawn', 'shrimp'] },
    { label: 'chicken', terms: ['chicken'] },
    { label: 'beef', terms: ['beef'] },
  ];
  const requested = preferenceTerms.find((preference) => preference.terms.some((term) => requestText.includes(term)) && preference.terms.some((term) => packageText.includes(term)));
  if (requested) reasons.push(`Its listed package details include terms matching your ${requested.label} preference.`);
  return reasons.join(' ') || 'Gemini selected this as a possible fit based on your request and its current package listing.';
}

function parseModelOutput(text: string) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const parsed: unknown = JSON.parse(cleaned);
  return modelOutputSchema.parse(parsed);
}

const chat: RequestHandler = async (req, res) => {
  if (!env.geminiApiKey) {
    return sendError(res, 'The assistant is not configured yet. Please try again later.', {
      status: 503,
      code: 'AI_NOT_CONFIGURED',
    });
  }

  const { message, history } = req.body as {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
  };
  let packages: AssistantPackage[];
  try {
    packages = await getAvailableAssistantPackages();
  } catch {
    return sendError(res, 'Catering package information is temporarily unavailable. Please try again shortly.', {
      status: 503,
      code: 'AI_PACKAGE_DATA_UNAVAILABLE',
    });
  }

  try {
    const transcript = [...history.map((item) => item.content), message].join('\n');
    const isRecommendationRequest = recommendationIntent(transcript);
    const guestCount = readGuestCount(transcript);
    const budget = readBudget(transcript);
    if (isRecommendationRequest && packages.length === 0) {
      return sendSuccess(res, {
        reply: 'There are no active, approved catering packages in the current listings yet. I can still help with general event planning questions.',
        recommendations: [],
      }, { message: 'No active catering packages are currently listed' });
    }
    if (budget && !guestCount) {
      return sendSuccess(res, {
        reply: 'To compare package totals with your budget accurately, how many guests do you expect?',
        recommendations: [],
      }, { message: 'More event details are needed to compare package prices' });
    }
    const inferredCurrency = budget?.currency ?? (new Set(packages.map((item) => item.currency)).size === 1 ? packages[0]?.currency : undefined);
    const candidates = packages.filter((item) => {
      if (guestCount && (guestCount < item.capacity.minGuests || guestCount > item.capacity.maxGuests)) return false;
      if (budget) {
        if (inferredCurrency !== item.currency) return false;
        const estimatedTotal = packageEstimate(item, guestCount);
        if (estimatedTotal === null || estimatedTotal > budget.amountMinor) return false;
      }
      return true;
    });
    const availableIds = new Set(candidates.map((item) => item.id));
    const packageContext = candidates.map((item) => ({
      ...item,
      estimatedTotalMinorForGuestCount: packageEstimate(item, guestCount),
      requestedGuestCount: guestCount ?? null,
      withinRecognizedBudget: budget ? true : null,
    }));
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [{
          role: 'user',
          parts: [{ text: [
            `Current approved, active Feastify package catalog (JSON data only):\n${JSON.stringify(packageContext)}`,
            `Previous conversation history (customer supplied):\n${history.map((item) => `${item.role.toUpperCase()}: ${item.content}`).join('\n') || '(none)'}`,
            `Current customer message:\n${message}`,
          ].join('\n\n') }],
        }],
        config: {
          systemInstruction: [
            'You are CaterPro Assistant, a helpful Feastify catering assistant. Understand natural language requests including event type, guest count, budget, food preferences, and special requirements.',
            'Use only package IDs present in the supplied catalog. Never invent package facts, availability, names, menu items, capacity, or prices.',
            'Output only JSON with exactly two keys: reply (a concise string) and recommendedPackageIds (an array of package ID strings).',
            'Select up to three matching IDs from the supplied candidate catalog. If no package is suitable, return an empty ID array and clearly say so in reply. For general questions, answer normally and return an empty ID array.',
            'Do not include package names, prices, capacity, menu, or availability facts in reply. The server adds authoritative package details and evidence-based reasons separately. Do not calculate or quote prices in reply.',
            'When recognized guest count or budget candidate filtering is present, recommend only candidates whose capacity and recognized budget are satisfied.',
          ].join(' '),
          responseMimeType: 'application/json',
          maxOutputTokens: 1200,
        },
      });
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
      if (status === 400 || status === 401 || status === 403) {
        return sendError(res, 'The assistant configuration is invalid. Please contact support.', {
          status: 503,
          code: 'AI_CONFIGURATION_INVALID',
        });
      }
      return sendError(res, 'The assistant is temporarily unavailable. Please try again shortly.', {
        status: 502,
        code: 'AI_PROVIDER_UNAVAILABLE',
      });
    }
    const rawText = response.text?.trim();

    if (!rawText) {
      return sendError(res, 'The assistant could not generate a response. Please try again.', {
        status: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }

    let modelOutput: z.infer<typeof modelOutputSchema>;
    try {
      modelOutput = parseModelOutput(rawText);
    } catch {
      return sendError(res, 'The assistant returned an invalid response. Please try again.', {
        status: 502,
        code: 'AI_INVALID_RESPONSE',
      });
    }
    const recommendedPackages = (isRecommendationRequest ? [...new Set(modelOutput.recommendedPackageIds)] : [])
      .filter((id) => availableIds.has(id))
      .slice(0, 3)
      .flatMap((id) => {
        const item = candidates.find((candidate) => candidate.id === id);
        if (!item) return [];
        return [{
          id: item.id,
          reason: recommendationReason(item, guestCount, budget, transcript),
          name: item.name,
          categoryName: item.categoryName,
          summary: item.summary,
          currency: item.currency,
          basePriceMinor: item.basePriceMinor,
          pricingType: item.pricingType,
          capacity: item.capacity,
          guestCount: guestCount ?? null,
          estimatedTotalMinor: packageEstimate(item, guestCount),
          menus: item.menus,
          inclusions: item.inclusions,
        }];
      });
    const reply = isRecommendationRequest
      ? recommendedPackages.length > 0
        ? `I found ${recommendedPackages.length} active package option${recommendedPackages.length === 1 ? '' : 's'} that fit the details you shared. Their current listing details are below.`
        : packages.length === 0
          ? 'There are no active, approved catering packages in the current listings yet. I can still help with general event planning questions.'
          : 'I could not confidently match an active package to those requirements. You can try another guest count, budget, or menu preference.'
      : modelOutput.reply;

    return sendSuccess(res, { reply, recommendations: recommendedPackages }, { message: 'AI response generated successfully' });
  } catch {
    return sendError(res, 'The assistant could not process your request. Please try again.', {
      status: 500,
      code: 'AI_REQUEST_FAILED',
    });
  }
};

export const aiController = { chat } satisfies { chat: RequestHandler };
