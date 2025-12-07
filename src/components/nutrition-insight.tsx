'use client';

import React, { useState, useTransition } from 'react';
import { Bot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { getPersonalizedNutritionSuggestions } from '@/ai/flows/personalized-nutrition-suggestions';
import type { PersonalizedNutritionSuggestionsOutput } from '@/ai/flows/personalized-nutrition-suggestions';
import type { GoalSettings, DayData, HistoricalData } from '@/lib/types';
import { Skeleton } from './ui/skeleton';

type NutritionInsightProps = {
  goals: GoalSettings;
  dayData: DayData;
  historicalData: HistoricalData;
};

const NutritionInsight: React.FC<NutritionInsightProps> = ({ goals, dayData, historicalData }) => {
  const [isPending, startTransition] = useTransition();
  const [suggestions, setSuggestions] = useState<PersonalizedNutritionSuggestionsOutput | null>(null);
  const [dietaryPreferences, setDietaryPreferences] = useState('No special preferences');
  const [fitnessGoals, setFitnessGoals] = useState('General health and weight maintenance');
  const { toast } = useToast();

  const handleGetSuggestions = () => {
    startTransition(async () => {
      setSuggestions(null);
      try {
        const currentMacros = Object.values(dayData.meals).flat().reduce((acc, meal) => {
            acc.protein += meal.protein;
            acc.carbs += meal.carbs;
            acc.fat += meal.fat;
            return acc;
        }, { protein: 0, carbs: 0, fat: 0 });

        const result = await getPersonalizedNutritionSuggestions({
          dietaryPreferences,
          fitnessGoals,
          historicalData: JSON.stringify(historicalData, null, 2),
          currentMacros: JSON.stringify({ current: currentMacros, goal: { protein: goals.protein, carbs: goals.carbs, fat: goals.fat } }, null, 2),
        });
        setSuggestions(result);
      } catch (error) {
        console.error(error);
        toast({ variant: 'destructive', title: 'AI Error', description: 'Could not get suggestions.' });
      }
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Bot className="h-6 w-6 text-primary" />
        <CardTitle>AI Nutritionist</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="dietary-prefs">Dietary Preferences</Label>
          <Textarea 
            id="dietary-prefs"
            value={dietaryPreferences} 
            onChange={(e) => setDietaryPreferences(e.target.value)}
            placeholder="e.g., vegetarian, gluten-free"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fitness-goals">Fitness Goals</Label>
          <Textarea 
            id="fitness-goals"
            value={fitnessGoals} 
            onChange={(e) => setFitnessGoals(e.target.value)}
            placeholder="e.g., weight loss, muscle gain"
          />
        </div>
        
        {isPending && (
          <div className="space-y-4 pt-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        )}

        {suggestions && (
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="food">
              <AccordionTrigger>Food Recommendations</AccordionTrigger>
              <AccordionContent className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap">
                {suggestions.foodRecommendations}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="macros">
              <AccordionTrigger>Macro Adjustments</AccordionTrigger>
              <AccordionContent className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-wrap">
                {suggestions.macroAdjustments}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleGetSuggestions} disabled={isPending} className="w-full">
          {isPending ? 'Generating...' : 'Get Suggestions'}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default NutritionInsight;
