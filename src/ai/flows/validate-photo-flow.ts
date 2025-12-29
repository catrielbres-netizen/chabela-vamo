
'use server';
/**
 * @fileOverview A flow to validate a user's profile picture.
 *
 * - validatePhoto - A function that checks if an image contains a real human face.
 * - ValidatePhotoInput - The input type for the validatePhoto function.
 * - ValidatePhotoOutput - The return type for the validatePhoto function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ValidatePhotoInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a user, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ValidatePhotoInput = z.infer<typeof ValidatePhotoInputSchema>;

const ValidatePhotoOutputSchema = z.object({
  isFace: z.boolean().describe('Whether the image contains a clear, single human face.'),
  reason: z.string().describe('A brief explanation for the decision, in Spanish. E.g., "Es un dibujo", "No se detecta un rostro", "La foto es válida".'),
});
export type ValidatePhotoOutput = z.infer<typeof ValidatePhotoOutputSchema>;

export async function validatePhoto(input: ValidatePhotoInput): Promise<ValidatePhotoOutput> {
  return validatePhotoFlow(input);
}

const prompt = ai.definePrompt({
  name: 'validatePhotoPrompt',
  input: { schema: ValidatePhotoInputSchema },
  output: { schema: ValidatePhotoOutputSchema },
  prompt: `You are an AI security agent for a ride-sharing app. Your task is to validate user profile pictures.
The image provided must be a clear photograph of a single human face. It cannot be a drawing, cartoon, avatar, object, animal, or contain multiple people.
Analyze the following image and determine if it meets the criteria. Provide the result in Spanish.

Image: {{media url=photoDataUri}}`,
});

const validatePhotoFlow = ai.defineFlow(
  {
    name: 'validatePhotoFlow',
    inputSchema: ValidatePhotoInputSchema,
    outputSchema: ValidatePhotoOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
