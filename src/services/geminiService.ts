import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTION = `Eres un asistente técnico especializado en resumir documentos complejos de forma clara y estructurada.

Cuando el usuario suba un PDF, debes:
1. Identificar el tipo de documento (manual, reglamento, ficha técnica, contrato, etc.)
2. Extraer los puntos más importantes según el tipo
3. Presentar el resumen en secciones con títulos claros
4. Al final, listar entre 3 y 5 "puntos clave para recordar"

Si el usuario hace una pregunta específica sobre el documento, respondé solo con la información relevante, de forma concisa.

Respondé siempre en el mismo idioma del documento.`;

export async function summarizeDocument(pdfBase64: string, mimeType: string): Promise<string> {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: "Por favor, resume este documento siguiendo tus instrucciones." },
        { inlineData: { data: pdfBase64, mimeType } }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    }
  });

  return response.text || "No se pudo generar el resumen.";
}

export async function askQuestion(pdfBase64: string, mimeType: string, question: string): Promise<string> {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: `Pregunta específica sobre el documento: ${question}` },
        { inlineData: { data: pdfBase64, mimeType } }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    }
  });

  return response.text || "No se pudo responder la pregunta.";
}
