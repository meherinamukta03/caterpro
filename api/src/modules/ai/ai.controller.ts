import type { RequestHandler } from 'express';
import { GoogleGenAI } from '@google/genai';

import { connectDatabase, getDatabase } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendError, sendSuccess } from '../../utils/response.js';
import { CategoryModel } from '../category/category.model.js';
import { PackageModel } from '../package/package.model.js';

interface CatalogPackage {
  id: string;
  name: string;
  slug: string;
  summary: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  maxGuests: number;
  categoryName: string;
  menus: string[];
  inclusions: string[];
}

async function loadPublicPackageCatalog(): Promise<CatalogPackage[]> {
  await connectDatabase();
  const users = await getDatabase()
    .collection('user')
    .find({ role: 'MANAGER', isActive: { $ne: false } })
    .project({ _id: 1 })
    .toArray();
  const managerIds = users.map((user) => String(user._id));
  if (managerIds.length === 0) return [];

  const docs = await PackageModel.find({
    approvalStatus: 'APPROVED',
    'availability.isActive': true,
    deletedAt: null,
    createdBy: { $in: managerIds },
  })
    .select('name slug summary basePriceMinor currency capacity pricing categoryId menus inclusions')
    .sort({ isFeatured: -1, featuredRank: -1, createdAt: -1 })
    .limit(40)
    .lean();

  const categories = await CategoryModel.find({ deletedAt: null }).select('name').lean();
  const categoryNameById = new Map(categories.map((category) => [String(category._id), category.name]));

  return docs.map((pkg) => ({
    id: String(pkg._id),
    name: pkg.name,
    slug: pkg.slug,
    summary: pkg.summary,
    pricePerPerson: pkg.basePriceMinor / 100,
    currency: pkg.currency,
    minGuests: pkg.capacity?.minGuests ?? 1,
    maxGuests: pkg.capacity?.maxGuests ?? pkg.capacity?.minGuests ?? 1,
    categoryName: categoryNameById.get(String(pkg.categoryId)) ?? 'Catering',
    menus: (pkg.menus ?? []).flatMap((menu) => menu.items.map((item) => `${item.name} (${item.foodCategory ?? menu.title})`)),
    inclusions: pkg.inclusions ?? [],
  }));
}

/** Deterministic, real-package suggestions grounded in the current MongoDB catalog. */
function suggestPackages(catalog: CatalogPackage[], message: string): CatalogPackage[] {
  const text = message.toLowerCase();
  const guestMatch = /(?:for\s+)?(\d{1,4})\s*(?:guests?|people|persons?|attendees?)/.exec(text);
  const guestCount = guestMatch ? Number(guestMatch[1]) : null;
  const budgetMatch = /(?:budget|under|within|below)\s*(?:bdt|tk|taka|\$)?\s*(\d{2,7})/i.exec(text);
  const budgetPerPerson = budgetMatch ? Number(budgetMatch[1]) : null;

  const scored = catalog.map((pkg) => {
    let score = 0;
    if (guestCount !== null) {
      if (guestCount < pkg.minGuests || guestCount > pkg.maxGuests) score -= 3;
      else score += 3;
    }
    if (budgetPerPerson !== null) {
      if (pkg.pricePerPerson > budgetPerPerson) score -= 3;
      else score += 2;
    }
    const keywords = `${pkg.name} ${pkg.summary} ${pkg.categoryName} ${pkg.menus.join(' ')} ${pkg.inclusions.join(' ')}`.toLowerCase();
    for (const word of text.split(/[^a-z0-9]+/).filter((part) => part.length > 3)) {
      if (keywords.includes(word)) score += 1;
    }
    return { pkg, score };
  });

  return scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((entry) => entry.pkg);
}

function catalogInstruction(catalog: CatalogPackage[]): string {
  const data = catalog.length === 0
    ? 'There are currently no approved, visible catering packages published on Feastify.'
    : catalog.map((pkg) => [
        `- ${pkg.name} (id: ${pkg.id}, slug: ${pkg.slug})`,
        `  Category: ${pkg.categoryName}; Price: ${pkg.pricePerPerson} ${pkg.currency} per person; Guests: ${pkg.minGuests}-${pkg.maxGuests}`,
        `  Summary: ${pkg.summary}`,
        pkg.menus.length ? `  Menu items: ${pkg.menus.join(', ')}` : '  Menu items: not listed',
        pkg.inclusions.length ? `  Inclusions: ${pkg.inclusions.join(', ')}` : '  Inclusions: not listed',
      ].join('\n')).join('\n');

  return [
    'You are CaterPro Assistant, the catering assistant for Feastify.',
    'Answer booking FAQs (customers submit booking requests, managers accept/reject, no advance payment or price negotiation), payment FAQs (full payment through Stripe Checkout only after the manager marks an event Completed; payment is verified by Stripe webhook), and general event-planning questions.',
    'When recommending packages, use ONLY the current Feastify catalog below. Copy package names, prices, guest limits, and menu items exactly. Never invent package names, prices, availability, or menu items.',
    'If the catalog is empty or no listed package matches the request, say so clearly and direct the user to browse /packages. Explain that manager approval and availability can change.',
    'Be polite, concise, and distinguish confirmed catalog facts from general suggestions.',
    'CURRENT APPROVED & VISIBLE CATALOG (source: MongoDB):',
    data,
  ].join('\n');
}

const chat: RequestHandler = async (req, res) => {
  if (!env.geminiApiKey) {
    return sendError(res, 'The assistant is not configured. Set the Gemini API key on the server and restart the API.', {
      status: 503,
      code: 'AI_NOT_CONFIGURED',
    });
  }

  const { message } = req.body as { message: string };
  try {
    const catalog = await loadPublicPackageCatalog();
    const recommendations = suggestPackages(catalog, message).map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      slug: pkg.slug,
      summary: pkg.summary,
      pricePerPerson: pkg.pricePerPerson,
      currency: pkg.currency,
      minGuests: pkg.minGuests,
      maxGuests: pkg.maxGuests,
      categoryName: pkg.categoryName,
    }));

    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    let response;
    try {
      try {
        response = await ai.interactions.create({
          model: 'gemini-3.8-flash',
          input: message,
          store: false,
          system_instruction: catalogInstruction(catalog),
          generation_config: { max_output_tokens: 1200 },
        });
      } catch (primaryError) {
        const primaryStatus =
          primaryError && typeof primaryError === 'object' && 'status' in primaryError
            ? primaryError.status
            : undefined;
        if (primaryStatus === 503 || primaryStatus === 429 || primaryStatus === 404) {
          response = await ai.interactions.create({
            model: 'gemini-2.5-flash',
            input: message,
            store: false,
            system_instruction: catalogInstruction(catalog),
            generation_config: { max_output_tokens: 1200 },
          });
        } else {
          throw primaryError;
        }
      }
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
      if (status === 400 || status === 401 || status === 403) {
        return sendError(res, 'The assistant configuration is invalid. Please check the server Gemini API key.', {
          status: 503,
          code: 'AI_CONFIGURATION_INVALID',
        });
      }
      if (status === 429) {
        return sendError(res, 'The assistant is receiving too many requests. Please wait a moment and try again.', {
          status: 429,
          code: 'AI_RATE_LIMITED',
        });
      }
      console.error(`[ai] Gemini request failed${typeof status === 'number' ? ` with status ${status}` : ''}.`);
      return sendError(res, 'The assistant is temporarily unavailable. Please try again shortly.', {
        status: 502,
        code: 'AI_PROVIDER_UNAVAILABLE',
      });
    }

    const rawText = response.output_text?.trim();

    if (!rawText) {
      return sendError(res, 'The assistant could not generate a response. Please try again.', {
        status: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }

    return sendSuccess(res, { reply: rawText, recommendations }, { message: 'AI response generated successfully' });
  } catch (error) {
    console.error(`[ai] Gemini request failed (${error instanceof Error ? error.name : 'unknown error'}).`);
    return sendError(res, 'The assistant could not process your request. Please try again.', {
      status: 500,
      code: 'AI_REQUEST_FAILED',
    });
  }
};

export const aiController = { chat };
