"use server";

import type { ChatMessage } from "@/types";
import { Chat, GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const imageGenerationModel = "imagen-4.0-generate-001";
const chatModel = "gemini-2.5-flash";

/**
 * Generates a set of 6 coloring pages (1 cover, 5 pages) based on a theme and name.
 * @param theme - The theme for the coloring book.
 * @param childsName - The name of the child for the cover.
 * @returns A promise that resolves to an array of base64 image strings.
 */
export const generateColoringPages = async (
  theme: string,
  childsName: string
): Promise<string[]> => {
  const prompts = [
    // Cover prompt
    `A fun, friendly, and simple coloring book cover for a child named "${childsName}". The theme is "${theme}". The text "${childsName}'s Coloring Adventure" should be prominent. The style must be clean black and white line art with very thick, bold outlines, suitable for a young child to color. No shading, no complex details, on a pure white background.`,
    // Page prompts
    ...Array.from(
      { length: 5 },
      (_, i) =>
        `Page ${
          i + 1
        } of a children's coloring book with the theme "${theme}". The image must be a simple, cute, and clear scene or character related to the theme. It must be black and white line art with very thick, bold outlines, with no shading, on a pure white background. Easy for a young child to color.`
    ),
  ];

  try {
    const imagePromises = prompts.map((prompt) =>
      ai.models.generateImages({
        model: imageGenerationModel,
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: "image/png",
          aspectRatio: "1:1",
        },
      })
    );

    const responses = await Promise.all(imagePromises);

    const base64Images = responses.map((response) => {
      if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
      }
      throw new Error("Image generation failed for one or more pages.");
    });

    return base64Images;
  } catch (error) {
    console.error("Error generating coloring pages:", error);
    throw new Error(
      "Failed to generate coloring pages. Please check your API key and try again."
    );
  }
};

let chat: Chat | null = null;

/**
 * Sends a message to the chat bot and gets a response.
 * @param history - The current chat history.
 * @param newMessage - The new message from the user.
 * @returns A promise that resolves to the bot's response text.
 */
export const chatWithBot = async (
  history: ChatMessage[],
  newMessage: string
): Promise<string> => {
  try {
    if (!chat) {
      // Transform history for initial chat creation
      const geminiHistory = history.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      chat = ai.chats.create({
        model: chatModel,
        history: geminiHistory,
        config: {
          systemInstruction:
            "You are a friendly and helpful assistant for a children's coloring book app. Keep your answers short, fun, and kid-friendly.",
        },
      });
    }

    const result = await chat.sendMessage(newMessage);
    return result.text;
  } catch (error) {
    console.error("Error in chatWithBot:", error);
    chat = null; // Reset chat on error
    throw new Error("Failed to get a response from the chat bot.");
  }
};
