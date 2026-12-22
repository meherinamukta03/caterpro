import type { RequestHandler } from 'express';
import { GoogleGenAI } from '@google/genai';

import { env } from '../../config/env.js';
import { sendError, sendSuccess } from '../../utils/response.js';

const chat: RequestHandler = async (req, res) => {
  if (!env.geminiApiKey) {
    return sendError(res, 'The assistant is not configured yet. Please try again later.', {
      status: 503,
      code: 'AI_NOT_CONFIGURED',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: req.body.message,
      config: {
        systemInstruction: 'You are CaterPro Assistant, a helpful assistant for Feastify catering customers. Be clear, friendly, and concise.',
        maxOutputTokens: 800,
      },
    });
    const reply = response.text?.trim();

    if (!reply) {
      return sendError(res, 'The assistant could not generate a response. Please try again.', {
        status: 502,
        code: 'AI_EMPTY_RESPONSE',
      });
    }

    return sendSuccess(res, { reply }, { message: 'AI response generated successfully' });
  } catch {
    // Keep provider errors and configuration details out of responses and logs.
    return sendError(res, 'The assistant is temporarily unavailable. Please try again shortly.', {
      status: 502,
      code: 'AI_PROVIDER_UNAVAILABLE',
    });
  }
};

export const aiController = { chat } satisfies { chat: RequestHandler };
