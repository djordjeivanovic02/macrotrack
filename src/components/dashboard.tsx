'use client';

import React, { useState, useTransition, useMemo } from 'react';
import { format, subDays, addDays } from 'date-fns';
import { useToast } from "@/hooks/use-toast";
import { getDayData, getHistoricalData, copyYesterdayMeals } from '@/lib/actions';
import type { GoalSettings, DayData, FavoriteMeal, HistoricalData, Meal, MealType } from '@/lib/types';
import DashboardHeader from '@/components/dashboard-header';
import MacroSummary from '@/components/macro-summary';
import MealLogger from '@/components/meal-logger';
import HistoricalChart from '@/components/historical-chart';
import NutritionInsight from '@/components/nutrition-insight';
import DailyGoals from './daily-goals';

type DashboardProps = {
  initialDate: Date;
  initialGoals: GoalSettings;
  initialDayData: DayData;
  initialFavoriteMeals: FavoriteMeal[];
  initialHistoricalData: HistoricalData;
};

export function Dashboard({
  initialDate,
  initialGoals,
  initialDayData,
  initialFavoriteMeals,
  initialHistoricalData,
}: DashboardProps) {
  const [currentDate, setCurrentDate] = useState(initialDate);
  const [goals, setGoals] = useState(initialGoals);
  const [dayData, setDayData] = useState(initialDayData);
  const [favoriteMeals, setFavoriteMeals] = useState(initialFavoriteMeals);
  const [historicalData, setHistoricalData] = useState(initialHistoricalData);
  
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handleDateChange = (date: Date) => {
    startTransition(async () => {
      try {
        const newDayData = await getDayData(format(date, 'yyyy-MM-dd'));
        setDayData(newDayData);
        const newHistoricalData = await getHistoricalData(date);
        setHistoricalData(newHistoricalData);
        setCurrentDate(date);
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "Failed to fetch data for the selected date." });
      }
    });
  };

  const handleRefreshData = (date: Date = currentDate) => {
    handleDateChange(date);
  }

  const handleCopyYesterday = () => {
    startTransition(async () => {
      try {
        await copyYesterdayMeals(format(currentDate, 'yyyy-MM-dd'));
        handleRefreshData();
        toast({ title: "Success", description: "Yesterday's meals have been copied." });
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "Failed to copy yesterday's meals." });
      }
    });
  };

  const totals = useMemo(() => {
    const allMeals = Object.values(dayData.meals).flat();
    return allMeals.reduce(
      (acc, meal) => {
        acc.calories += meal.calories;
        acc.protein += meal.protein;
        acc.carbs += meal.carbs;
        acc.fat += meal.fat;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [dayData.meals]);

  return (
    <div className={`min-h-screen w-full bg-background text-foreground ${isPending ? 'opacity-75' : ''}`}>
      <DashboardHeader
        currentDate={currentDate}
        onDateChange={handleDateChange}
        onCopyYesterday={handleCopyYesterday}
        isPending={isPending}
      />
      <main className="p-2 sm:p-4 md:p-6 grid gap-6 grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <MacroSummary goals={goals} totals={totals} />
          <MealLogger 
            meals={dayData.meals} 
            date={format(currentDate, 'yyyy-MM-dd')}
            favoriteMeals={favoriteMeals}
            onMealUpdate={handleRefreshData}
          />
        </div>
        <div className="lg:col-span-1 flex flex-col gap-6">
          <DailyGoals goals={goals} onGoalsUpdate={setGoals}/>
          <HistoricalChart data={historicalData} />
          <NutritionInsight 
            goals={goals} 
            dayData={dayData}
            historicalData={historicalData}
          />
        </div>
      </main>
    </div>
  );
}
