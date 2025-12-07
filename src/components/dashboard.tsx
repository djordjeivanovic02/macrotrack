'use client';

import React, { useState, useTransition, useMemo, useEffect } from 'react';
import { format, subDays, startOfDay } from 'date-fns';
import { useToast } from "@/hooks/use-toast";
import { copyYesterdayMeals, getHistoricalDataClient } from '@/lib/actions';
import type { GoalSettings, DayData, FavoriteMeal, HistoricalData, Meal, MealType } from '@/lib/types';
import DashboardHeader from '@/components/dashboard-header';
import MacroSummary from '@/components/macro-summary';
import MealLogger from '@/components/meal-logger';
import HistoricalChart from '@/components/historical-chart';
import NutritionInsight from '@/components/nutrition-insight';
import DailyGoals from './daily-goals';
import { useCollection, useDoc, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where, Timestamp } from 'firebase/firestore';

type DashboardProps = {
  initialDate: Date;
  initialHistoricalData: HistoricalData;
};

export function Dashboard({
  initialDate,
  initialHistoricalData,
}: DashboardProps) {
  const [currentDate, setCurrentDate] = useState(initialDate);
  const [historicalData, setHistoricalData] = useState(initialHistoricalData);
  
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const { user } = useUser();
  const firestore = useFirestore();
  const dateStr = format(currentDate, 'yyyy-MM-dd');

  // --- Firestore Data Hooks ---
  const goalsRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid, 'settings', 'goals') : null, [firestore, user]);
  const { data: goals, isLoading: goalsLoading } = useDoc<GoalSettings>(goalsRef);

  const dailyGoalId = dateStr;
  const mealsColRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'dailyGoals', dailyGoalId, 'meals') : null, [firestore, user, dailyGoalId]);
  const { data: meals, isLoading: mealsLoading } = useCollection<Meal>(mealsColRef);

  const favoriteMealsColRef = useMemoFirebase(() => user ? collection(firestore, 'users', user.uid, 'favoriteMeals') : null, [firestore, user]);
  const { data: favoriteMeals, isLoading: favMealsLoading } = useCollection<FavoriteMeal>(favoriteMealsColRef);

  const dayData: DayData = useMemo(() => {
    const mealMap: Record<MealType, Meal[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
    (meals || []).forEach(meal => {
        const typedMeal = meal as Meal & { mealType: MealType };
        if (typedMeal.mealType && mealMap[typedMeal.mealType]) {
            mealMap[typedMeal.mealType].push(typedMeal);
        }
    });
    return {
        date: dateStr,
        goals: goals ?? { calories: 2500, protein: 180, carbs: 250, fat: 80 },
        meals: mealMap,
    };
  }, [dateStr, goals, meals]);

  const handleDateChange = (date: Date) => {
    startTransition(() => {
        setCurrentDate(date);
    });
  };

  useEffect(() => {
    if (user && firestore) {
      startTransition(async () => {
        try {
          const newHistoricalData = await getHistoricalDataClient(firestore, user.uid, currentDate);
          setHistoricalData(newHistoricalData);
        } catch (error) {
          toast({ variant: "destructive", title: "Error", description: "Failed to fetch historical data." });
        }
      });
    }
  }, [currentDate, user, firestore, toast]);


  const handleCopyYesterday = () => {
    startTransition(async () => {
      try {
        if (!user) throw new Error("User not logged in");
        await copyYesterdayMeals(format(currentDate, 'yyyy-MM-dd'));
        // Data will refresh automatically via hooks
        toast({ title: "Success", description: "Yesterday's meals have been copied." });
      } catch (error: any) {
        toast({ variant: "destructive", title: "Error", description: error.message || "Failed to copy yesterday's meals." });
      }
    });
  };

  const totals = useMemo(() => {
    return (meals || []).reduce(
      (acc, meal) => {
        acc.calories += meal.calories;
        acc.protein += meal.protein;
        acc.carbs += meal.carbs;
        acc.fat += meal.fat;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [meals]);

  return (
    <div className={`min-h-screen w-full bg-background text-foreground ${isPending || goalsLoading || mealsLoading || favMealsLoading ? 'opacity-75' : ''}`}>
      <DashboardHeader
        currentDate={currentDate}
        onDateChange={handleDateChange}
        onCopyYesterday={handleCopyYesterday}
        isPending={isPending}
      />
      <main className="p-2 sm:p-4 md:p-6 grid gap-6 grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <MacroSummary goals={dayData.goals} totals={totals} />
          <MealLogger 
            meals={dayData.meals} 
            date={dateStr}
            favoriteMeals={favoriteMeals || []}
            onMealUpdate={() => {}} // onMealUpdate is no longer needed as data is real-time
          />
        </div>
        <div className="lg:col-span-1 flex flex-col gap-6">
          <DailyGoals goals={dayData.goals} onGoalsUpdate={(newGoals) => {
            // Optimistic update
          }}/>
          <HistoricalChart data={historicalData} />
          <NutritionInsight 
            goals={dayData.goals} 
            dayData={dayData}
            historicalData={historicalData}
          />
        </div>
      </main>
    </div>
  );
}
