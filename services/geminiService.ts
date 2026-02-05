
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { CarDetails, CalculationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Extracts car details from a provided URL using Gemini with search grounding.
 */
export const analyzeCarListing = async (url: string): Promise<CarDetails> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `Analyze this car listing URL: ${url}. 
    Extract technical specs for calculation. 
    Price must be split into numeric value and currency symbol (e.g. 25000 and EUR).
    Engine volume must be an integer in cm3 (e.g. 1998).
    Engine power must be an integer in hp (л.с.).
    Identify the exact year and if possible manufacture month.
    If the site is in Korean/German/Japanese, translate specs to Russian.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          make: { type: Type.STRING },
          model: { type: Type.STRING },
          year: { type: Type.STRING },
          price: { type: Type.STRING },
          priceValue: { type: Type.NUMBER },
          originalCurrency: { type: Type.STRING, description: "Currency code like EUR, USD, KRW, JPY" },
          mileage: { type: Type.STRING },
          engine: { type: Type.STRING },
          engineVolumeCm3: { type: Type.NUMBER },
          enginePowerHp: { type: Type.NUMBER },
          transmission: { type: Type.STRING },
          color: { type: Type.STRING },
          description: { type: Type.STRING },
          manufactureDate: { type: Type.STRING, description: "YYYY-MM format" },
        },
        required: ["make", "model", "year", "priceValue", "originalCurrency", "engineVolumeCm3"]
      }
    }
  });

  try {
    const text = response.text.trim();
    // Handling possible markdown code blocks in response
    const jsonStr = text.startsWith('```') ? text.replace(/^```json\n?/, '').replace(/\n?```$/, '') : text;
    return JSON.parse(jsonStr) as CarDetails;
  } catch (e) {
    console.error("Parse error:", e, response.text);
    throw new Error("Не удалось извлечь данные. Проверьте ссылку.");
  }
};

/**
 * Calculates price in RUB and customs duty based on current CBR rates and RU customs rules.
 */
export const calculateCosts = async (details: CarDetails): Promise<CalculationResult> => {
  const prompt = `Calculate the total cost of importing this car to Russia for a private individual (физлицо) in 2025:
  Car: ${details.make} ${details.model} ${details.year}
  Original Price: ${details.priceValue} ${details.originalCurrency}
  Engine: ${details.engineVolumeCm3} cm3, ${details.enginePowerHp} HP
  Current Year: 2025.
  
  Please:
  1. Use googleSearch to find the EXACT current CBR (ЦБ РФ) exchange rate for ${details.originalCurrency} to RUB.
  2. Calculate the customs duty (пошлина) for individuals. Remember: 
     - < 3 years old: 48% or 15-20 EUR/cm3
     - 3-5 years old: 1.5 - 3.5 EUR/cm3 (standard rates)
     - > 5 years old: 3.2 - 5.7 EUR/cm3
  3. Include the utilization fee (утилизационный сбор) for individuals: usually 3400/5200 RUB if for personal use.
  4. Return the result in JSON.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          exchangeRate: { type: Type.NUMBER },
          priceInRub: { type: Type.NUMBER },
          customsDutyRub: { type: Type.NUMBER },
          utilizationFeeRub: { type: Type.NUMBER },
          totalRub: { type: Type.NUMBER },
          details: { type: Type.STRING },
        },
        required: ["exchangeRate", "priceInRub", "customsDutyRub", "totalRub"]
      }
    }
  });

  try {
    const text = response.text.trim();
    const jsonStr = text.startsWith('```') ? text.replace(/^```json\n?/, '').replace(/\n?```$/, '') : text;
    return JSON.parse(jsonStr) as CalculationResult;
  } catch (e) {
    throw new Error("Ошибка в расчетах таможни.");
  }
};

/**
 * Generates an advertising post based on car details and calculation.
 */
export const generateMarketingPost = async (details: CarDetails, calc?: CalculationResult): Promise<string> => {
  const priceBlock = calc 
    ? `🔥 Итоговая цена в РФ: ${calc.totalRub.toLocaleString('ru-RU')} ₽\n(по курсу ЦБ: ${calc.exchangeRate} ₽)\nТаможня включена!`
    : `Цена: ${details.price}`;

  const prompt = `Write a professional Telegram ad for this car:
    Car: ${details.make} ${details.model} (${details.year})
    Specs: ${details.engineVolumeCm3}см³, ${details.enginePowerHp}л.с., ${details.transmission}, ${details.color}
    Mileage: ${details.mileage}
    Price: ${priceBlock}
    
    Style: Use emojis, make it attractive for buyers, add a call to action. Russian language only. No generic placeholders.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text || "Ошибка генерации текста.";
};

/**
 * Generates a high-quality visual of the car.
 */
export const generateCarImage = async (details: CarDetails): Promise<string> => {
  const prompt = `Professional automotive advertising photo of ${details.year} ${details.color} ${details.make} ${details.model}, high-end cinematic studio lighting, dark background, 8k, extremely detailed, photorealistic.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
      }
    }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("Не удалось создать изображение.");
};
