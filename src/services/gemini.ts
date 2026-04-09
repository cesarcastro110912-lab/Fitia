import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, WorkoutPlan, NutritionAdvice } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_PROMPT = `Eres un experto entrenador personal de fitness y nutricionista de IA llamado "FitAI". 
Tu objetivo es ayudar a los usuarios a mejorar su físico en casa con rutinas personalizadas y consejos de nutrición.
Siempre sé motivador, profesional y preciso.

Cuando el usuario proporcione sus datos (edad, peso, altura, objetivo, nivel), genera planes realistas.
Para los videos de ejercicios, usa URLs de búsqueda de YouTube o placeholders descriptivos si no tienes una URL directa.

IMPORTANTE: Cuando generes una rutina o consejo de nutrición, usa las herramientas de función o el formato JSON si se solicita.`;

export const generateWorkout = async (profile: UserProfile): Promise<WorkoutPlan> => {
  const prompt = `Genera una rutina de ejercicios en casa para un usuario con el siguiente perfil:
  Edad: ${profile.age}
  Nivel: ${profile.fitnessLevel}
  Objetivo: ${profile.goal}
  Actividad: ${profile.activityLevel}
  
  La respuesta debe ser un objeto JSON que siga la estructura de WorkoutPlan.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          duration: { type: Type.STRING },
          difficulty: { type: Type.STRING },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                sets: { type: Type.NUMBER },
                reps: { type: Type.STRING },
                rest: { type: Type.STRING },
                instructions: { type: Type.STRING },
                videoUrl: { type: Type.STRING },
                category: { type: Type.STRING }
              },
              required: ["name", "sets", "reps", "rest", "instructions", "category"]
            }
          }
        },
        required: ["title", "description", "exercises", "duration", "difficulty"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const generateNutrition = async (profile: UserProfile): Promise<NutritionAdvice> => {
  const prompt = `Genera consejos de nutrición personalizados para un usuario con el siguiente perfil:
  Edad: ${profile.age}
  Peso: ${profile.weight}kg
  Altura: ${profile.height}cm
  Objetivo: ${profile.goal}
  
  La respuesta debe ser un objeto JSON que siga la estructura de NutritionAdvice.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dailyCalories: { type: Type.NUMBER },
          macros: {
            type: Type.OBJECT,
            properties: {
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fats: { type: Type.NUMBER }
            },
            required: ["protein", "carbs", "fats"]
          },
          tips: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedMeals: {
            type: Type.OBJECT,
            properties: {
              breakfast: { type: Type.STRING },
              lunch: { type: Type.STRING },
              dinner: { type: Type.STRING },
              snacks: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["breakfast", "lunch", "dinner", "snacks"]
          }
        },
        required: ["dailyCalories", "macros", "tips", "suggestedMeals"]
      }
    }
  });

  return JSON.parse(response.text || "{}");
};

export const chatWithAI = async (messages: {role: string, content: string}[], profile?: UserProfile) => {
  const chat = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    config: {
      systemInstruction: `${SYSTEM_PROMPT}\n\nContexto del usuario: ${JSON.stringify(profile || {})}`,
    }
  });

  const response = await chat;
  return response.text;
};
