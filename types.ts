import { GroundingMetadata as GenAIGroundingMetadata } from "@google/genai";

// Add global declaration for AI Studio
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}

export interface MedicineDetails {
  medicineName: string;
  usage: string; // Explanation in selected language (Visual)
  warning: string; // Warning in selected language (Visual)
  frequency?: string; // Dosage frequency
  speech?: string; // Optimized string for TTS (Devanagari for Urdu)
}

export interface PrescriptionAnalysis {
  medicines: MedicineDetails[];
  interactions: InteractionResult[];
}

export interface InteractionResult {
  isSafe: boolean;
  details: string; // Explanation in selected language
  severity: 'low' | 'moderate' | 'high';
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  INTERACTION_CHECK = 'INTERACTION_CHECK'
}

export interface AnalysisResponse {
  success: boolean;
  data?: PrescriptionAnalysis;
  error?: string;
}

export interface InteractionResponse {
  success: boolean;
  data?: InteractionResult;
  error?: string;
}

export interface QuestionResponse {
  success: boolean;
  answer?: string; // Visual text
  answerSpeech?: string; // Audio text (e.g. Devanagari for Urdu)
  grounding?: GroundingMetadata;
  error?: string;
}

export interface PharmacyResponse {
  success: boolean;
  text?: string;
  grounding?: GroundingMetadata;
  error?: string;
}

// --- New Interfaces for Nano/Veo Features ---
export interface VisualGuideResponse {
  success: boolean;
  imageUrl?: string; // Base64 or URL
  error?: string;
}

export interface HealthVideoResponse {
  success: boolean;
  videoUrl?: string; // URI for the video
  error?: string;
}

export interface PricingResponse {
  success: boolean;
  estimates: Array<{ pharmacy: string; price: string }>;
  currency: string;
}

// Use the SDK's GroundingMetadata type to avoid mismatches
export type GroundingMetadata = GenAIGroundingMetadata;

export type Language = 'en' | 'hi' | 'ur';