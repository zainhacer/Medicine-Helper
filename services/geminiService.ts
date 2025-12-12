
import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { PrescriptionAnalysis, AnalysisResponse, InteractionResponse, InteractionResult, Language, QuestionResponse, MedicineDetails, PharmacyResponse, VisualGuideResponse, HealthVideoResponse, PricingResponse } from "../types";

// Helper to convert file to Base64
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const medicineDetailsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    medicineName: { type: Type.STRING },
    usage: { type: Type.STRING },
    warning: { type: Type.STRING },
    frequency: { type: Type.STRING, nullable: true },
    speech: { type: Type.STRING, description: "The spoken version of the usage and warning combined." }
  },
  required: ["medicineName", "usage", "warning", "speech"]
};

const interactionDetailsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    isSafe: { type: Type.BOOLEAN },
    severity: { type: Type.STRING, enum: ['low', 'moderate', 'high'] },
    details: { type: Type.STRING }
  },
  required: ["isSafe", "severity", "details"]
};

const prescriptionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    medicines: {
      type: Type.ARRAY,
      items: medicineDetailsSchema
    },
    interactions: {
      type: Type.ARRAY,
      items: interactionDetailsSchema,
      description: "List of interactions found BETWEEN the medicines in this list. Empty if safe."
    }
  },
  required: ["medicines", "interactions"]
};

const getLanguagePrompt = (lang: Language) => {
  switch (lang) {
    case 'hi':
      return "Output strictly in simple Hindi (Devanagari script preferred for elderly readability). 'speech' field should be the same as usage/warning but optimized for listening.";
    case 'ur':
      return "Output 'usage', 'warning', and 'speech' strictly in proper Urdu Script (اردو). Ensure the 'speech' text is written in a way that sounds natural when spoken.";
    default:
      return "Output strictly in simple English. 'speech' field should be conversational and clear.";
  }
};

// --- 1. Thinking Model for Deep Analysis (Gemini 3 Pro) ---
export const analyzeMedicineImage = async (base64Image: string, mimeType: string, lang: Language, history: string[] = []): Promise<AnalysisResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const langInstruction = getLanguagePrompt(lang);
    const historyContext = history.length > 0 
      ? `Patient Memory (Previously Scanned Medicines): ${history.join(', ')}. CRITICAL: Check if the NEW medicines in the image interact with these PREVIOUS medicines too.` 
      : "";

    const prompt = `
      You are a compassionate medical assistant for elderly people.
      Analyze this image. It could be a **medicine pill strip** OR a **handwritten doctor's prescription**.
      
      1. Identify EVERY single medicine name visible. Treat each as a separate entry.
      2. For EACH medicine, explain its USAGE and WARNING. ${langInstruction}
      3. Extract FREQUENCY if visible (e.g. BD, OD).
      4. CRITICAL: Perform an internal check. Are there any dangerous drug-to-drug interactions BETWEEN the medicines you just found in this image? If yes, list them in the 'interactions' array.
      
      ${historyContext}

      Output JSON with a list of 'medicines' and 'interactions'.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using Pro for complex vision/reasoning
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: prescriptionSchema,
        thinkingConfig: { thinkingBudget: 16000 } // Enable Thinking
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text) as PrescriptionAnalysis;
    return { success: true, data };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return { 
      success: false, 
      error: lang === 'hi' 
        ? "Maaf karein, photo saaf nahi hai. Phir se koshish karein." 
        : lang === 'ur'
        ? "معاف کیجئے، تصویر صاف نہیں ہے۔ دوبارہ کوشش کریں۔"
        : "Sorry, the image is not clear. Please try again."
    };
  }
};

// --- 1.5 Video Analysis (Video Understanding) ---
export const analyzeMedicineVideo = async (base64Video: string, mimeType: string, lang: Language, history: string[] = []): Promise<AnalysisResponse> => {
    // Re-use image analysis logic but with video model capabilities
    // Currently using same gemini-3-pro-preview model which supports video
    return analyzeMedicineImage(base64Video, mimeType, lang, history);
};


const interactionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    isSafe: { type: Type.BOOLEAN },
    severity: { type: Type.STRING, enum: ['low', 'moderate', 'high'] },
    details: { type: Type.STRING, description: "Explanation in the requested language." }
  },
  required: ["isSafe", "severity", "details"]
};

// --- 2. Fast AI Response (Flash Lite) for Simple Interaction Checks ---
export const checkDrugInteraction = async (medicine1: string, medicine2: string, lang: Language): Promise<InteractionResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const langInstruction = getLanguagePrompt(lang);

    const prompt = `
      Check for drug interactions between: ${medicine1} AND ${medicine2}.
      Output JSON: isSafe (boolean), severity (low/moderate/high), details (string). ${langInstruction}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite', // Using Flash Lite for speed
      contents: { text: prompt },
      config: {
        responseMimeType: "application/json",
        responseSchema: interactionSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");

    const data = JSON.parse(text) as InteractionResult;
    return { success: true, data };

  } catch (error) {
    return { 
      success: false, 
      error: lang === 'hi' ? "Jaanch safal nahi hui." : lang === 'ur' ? "جانچ ناکام ہوگئی۔" : "Interaction check failed." 
    };
  }
};

// --- 3. Grounded Q&A (Search Grounding) ---
export const askMedicineQuestion = async (
  medicine: MedicineDetails, 
  question: string, 
  lang: Language
): Promise<QuestionResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const langInstruction = getLanguagePrompt(lang);

    const prompt = `
      Context: Medicine: ${medicine.medicineName} (${medicine.usage}).
      User Question: "${question}"
      Answer simply and briefly. ${langInstruction}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { text: prompt },
      config: {
        tools: [{ googleSearch: {} }] // Enable Google Search Grounding
      }
    });
    
    const text = response.text;
    const grounding = response.candidates?.[0]?.groundingMetadata;

    return { 
      success: true, 
      answer: text, 
      answerSpeech: text, 
      grounding: grounding 
    };
  } catch (error) {
    console.error("Q&A Error", error);
    return { 
      success: false, 
      error: "Sorry, I cannot answer right now." 
    };
  }
};

// --- 4. Maps Grounding (Find Pharmacies) ---
export const findNearbyPharmacies = async (
  latitude: number, 
  longitude: number, 
  lang: Language
): Promise<PharmacyResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = lang === 'hi' 
      ? "Mere aas paas ki dawai ki dukan (pharmacy) dikhao." 
      : lang === 'ur'
      ? "میرے قریب دواخانے دکھائیں۔"
      : "Find pharmacies near me.";

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleMaps: {}}],
        toolConfig: {
          retrievalConfig: {
            latLng: { latitude, longitude }
          }
        }
      },
    });

    return {
      success: true,
      text: response.text,
      grounding: response.candidates?.[0]?.groundingMetadata
    };
  } catch (error) {
    console.error("Maps Error", error);
    return { success: false, error: "Could not find pharmacies." };
  }
};

// --- 5. Generate Speech (Gemini TTS) ---
export const generateGeminiTTS = async (text: string, lang: Language): Promise<string | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Select voice based on language for better accent/pronunciation
    // 'Kore' is often good for deeper, calmer tones; 'Aoede' is clear and bright.
    const voiceName = 'Aoede'; 

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Gemini TTS Error", error);
    return null;
  }
};

// --- 6. Transcribe Audio (Gemini STT) ---
// UPDATED: Now accepts mimeType to ensure correct decoding
export const transcribeAudio = async (audioBase64: string, mimeType: string, lang: Language): Promise<string | null> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Transcribe this audio exactly. Language is likely ${lang === 'hi' ? 'Hindi' : lang === 'ur' ? 'Urdu' : 'English'}. Return ONLY the text.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: audioBase64 } },
          { text: prompt }
        ]
      }
    });

    return response.text?.trim() || null;
  } catch (error) {
    console.error("STT Error", error);
    return null;
  }
};

// --- 7. Generate Visual Guide (Gemini 3 Pro Image) ---
export const generateVisualGuide = async (medicineName: string, usage: string): Promise<VisualGuideResponse> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        // Use gemini-3-pro-image-preview for high quality images
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: {
                parts: [{ text: `A clear, simple, medical illustration showing how to take ${medicineName}. Usage context: ${usage}. Minimalist style, high contrast.` }]
            },
            config: {
                imageConfig: {
                    aspectRatio: "1:1",
                    imageSize: "1K"
                }
            }
        });

        // Loop to find image part
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { success: true, imageUrl: `data:image/png;base64,${part.inlineData.data}` };
            }
        }
        return { success: false, error: "Image generation failed" };
    } catch (e: any) {
        console.error("Image Gen Error", e);
        return { success: false, error: e.message || "Image generation failed" };
    }
};

// --- 8. Generate Health Video (Veo 3.1) ---
export const generateHealthVideo = async (topic: string): Promise<HealthVideoResponse> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: `A smooth, calming, medical 3d animation explaining: ${topic}. Professional, high quality, soft lighting.`,
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '16:9'
            }
        });

        // Polling loop
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
            operation = await ai.operations.getVideosOperation({operation: operation});
        }

        const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (videoUri) {
             // Append API key as per documentation requirement for Veo download links
             return { success: true, videoUrl: `${videoUri}&key=${process.env.API_KEY}` };
        }
        return { success: false, error: "Video generation failed" };

    } catch (e: any) {
        console.error("Veo Error", e);
        return { success: false, error: e.message || "Could not generate video" };
    }
};

// --- 9. Pricing Simulation (Flash Lite) ---
const pricingSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        estimates: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    pharmacy: { type: Type.STRING },
                    price: { type: Type.STRING }
                }
            }
        },
        currency: { type: Type.STRING }
    }
};

export const getMedicinePriceEstimate = async (medicineName: string, lang: Language): Promise<PricingResponse> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        let context = "in India. Currency INR";
        let defaultCurrency = "INR";
        
        if (lang === 'en') {
             context = "in USA. Currency USD";
             defaultCurrency = "USD";
        } else if (lang === 'ur') {
             context = "in Pakistan. Currency PKR";
             defaultCurrency = "PKR";
        }

        const prompt = `Estimate the price of ${medicineName} at 3 different generic pharmacy types (Local, Chain, Online) ${context}. Output JSON.`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: { text: prompt },
            config: {
                responseMimeType: "application/json",
                responseSchema: pricingSchema
            }
        });
        
        const data = JSON.parse(response.text || '{}') as PricingResponse;
        return { success: true, estimates: data.estimates || [], currency: data.currency || defaultCurrency };
    } catch (e) {
        return { success: false, estimates: [], currency: 'INR' };
    }
};

// --- 10. Real-time Frame Check (Guidance) ---
const frameCheckSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        detected: { type: Type.BOOLEAN },
        message: { type: Type.STRING }
    },
    required: ["detected", "message"]
};

export const checkFrameQuality = async (base64Image: string): Promise<{detected: boolean, message: string}> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = "Is there a medicine (pill strip, bottle, prescription) clearly visible and roughly centered in this frame? Output JSON: detected (boolean), message (short string: 'Perfect, hold steady' or 'Move closer' or 'Too blurry').";
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: {
                parts: [
                    { inlineData: { mimeType: "image/jpeg", data: base64Image } },
                    { text: prompt }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: frameCheckSchema
            }
        });

        const data = JSON.parse(response.text || '{}');
        return { detected: data.detected, message: data.message || "" };
    } catch (e) {
        return { detected: false, message: "" };
    }
};
