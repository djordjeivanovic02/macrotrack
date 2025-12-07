'use server';

/**
 * @fileOverview AI tool provides customized food recommendations and macro adjustments based on the user's dietary preferences, historical data, and fitness goals.
 *
 * - getPersonalizedNutritionSuggestions - A function that handles the nutrition suggestion process.
 * - PersonalizedNutritionSuggestionsInput - The input type for the getPersonalizedNutritionSuggestions function.
 * - PersonalizedNutritionSuggestionsOutput - The return type for the getPersonalizedNutritionSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedNutritionSuggestionsInputSchema = z.object({
  dietaryPreferences: z
    .string()
    .describe('The user’s dietary preferences, such as vegetarian, vegan, gluten-free, etc.'),
  historicalData: z
    .string()
    .describe(
      'Historical data of the user’s calorie and macro intake, including meal logs and daily statistics.'
    ),
  fitnessGoals: z
    .string()
    .describe('The user’s fitness goals, such as weight loss, muscle gain, or general health.'),
  currentMacros: z
    .string()
    .describe('The user’s current macro intake and goals in JSON format'),
});
export type PersonalizedNutritionSuggestionsInput = z.infer<
  typeof PersonalizedNutritionSuggestionsInputSchema
>;

const PersonalizedNutritionSuggestionsOutputSchema = z.object({
  foodRecommendations: z
    .string()
    .describe('Personalized food recommendations based on user preferences and goals.'),
  macroAdjustments: z
    .string()
    .describe(
      'Suggested macro adjustments (protein, carbs, fat) to better align with fitness goals.'
    ),
});
export type PersonalizedNutritionSuggestionsOutput = z.infer<
  typeof PersonalizedNutritionSuggestionsOutputSchema
>;

export async function getPersonalizedNutritionSuggestions(
  input: PersonalizedNutritionSuggestionsInput
): Promise<PersonalizedNutritionSuggestionsOutput> {
  return personalizedNutritionSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedNutritionSuggestionsPrompt',
  input: {schema: PersonalizedNutritionSuggestionsInputSchema},
  output: {schema: PersonalizedNutritionSuggestionsOutputSchema},
  prompt: `You are an AI assistant that provides personalized food recommendations and macro adjustments based on user’s dietary preferences, historical data, and fitness goals.

  Dietary Preferences: {{{dietaryPreferences}}}
  Historical Data: {{{historicalData}}}
  Fitness Goals: {{{fitnessGoals}}}
  Current Macros: {{{currentMacros}}}

  Please provide food recommendations and macro adjustments to help the user make informed meal choices and optimize their diet effectively.

  Follow these instructions:
  *   Provide a bulleted list of specific food recommendations.
  *   Provide an explanation for the macro adjustments.
  *   Respond in a well-structured format.
  `,
});

const personalizedNutritionSuggestionsFlow = ai.defineFlow(
  {
    name: 'personalizedNutritionSuggestionsFlow',
    inputSchema: PersonalizedNutritionSuggestionsInputSchema,
    outputSchema: PersonalizedNutritionSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
