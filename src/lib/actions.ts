'use server';

import { revalidatePath } from 'next/cache';
import { format, subDays, startOfDay } from 'date-fns';
import type { GoalSettings, DayData, FavoriteMeal, HistoricalData, Meal, MealType } from './types';

// --- MOCK DATABASE ---
// In a real app, this would be replaced by Firestore calls.

let mockGoals: GoalSettings = {
  calories: 2500,
  protein: 180,
  carbs: 250,
  fat: 80,
};

const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
const mockDays: { [key: string]: DayData } = {
  [yesterday]: {
    date: yesterday,
    goals: mockGoals,
    meals: {
      breakfast: [{ id: 'y1', name: 'Scrambled Eggs', calories: 300, protein: 20, carbs: 5, fat: 22 }],
      lunch: [{ id: 'y2', name: 'Chicken Salad', calories: 500, protein: 40, carbs: 30, fat: 25 }],
      dinner: [{ id: 'y3', name: 'Steak and Veggies', calories: 700, protein: 60, carbs: 40, fat: 35 }],
      snack: [{ id: 'y4', name: 'Protein Shake', calories: 250, protein: 30, carbs: 10, fat: 5 }],
    }
  }
};

let mockFavorites: FavoriteMeal[] = [
  { id: 'fav1', name: 'Protein Shake', calories: 250, protein: 30, carbs: 10, fat: 5 },
  { id: 'fav2', name: 'Greek Yogurt', calories: 150, protein: 15, carbs: 10, fat: 5 },
];

// --- UTILITY FUNCTIONS ---

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const getEmptyDayData = (date: string): DayData => ({
  date,
  goals: mockGoals,
  meals: { breakfast: [], lunch: [], dinner: [], snack: [] },
});

// --- SERVER ACTIONS ---

export async function getGoals(): Promise<GoalSettings> {
  await delay(50);
  return mockGoals;
}

export async function updateGoals(newGoals: GoalSettings): Promise<GoalSettings> {
  await delay(100);
  mockGoals = newGoals;
  // Update goals for existing day data
  Object.keys(mockDays).forEach(date => {
    mockDays[date].goals = newGoals;
  });
  revalidatePath('/');
  return mockGoals;
}

export async function getDayData(date: string): Promise<DayData> {
  await delay(100);
  return mockDays[date] || getEmptyDayData(date);
}

export async function addMeal(date: string, mealType: MealType, meal: Omit<Meal, 'id'>): Promise<DayData> {
  await delay(150);
  if (!mockDays[date]) {
    mockDays[date] = getEmptyDayData(date);
  }
  const newMeal = { ...meal, id: Date.now().toString() };
  mockDays[date].meals[mealType].push(newMeal);
  revalidatePath('/');
  return mockDays[date];
}

export async function deleteMeal(date: string, mealType: MealType, mealId: string): Promise<DayData> {
  await delay(150);
  if (mockDays[date]) {
    mockDays[date].meals[mealType] = mockDays[date].meals[mealType].filter(m => m.id !== mealId);
    revalidatePath('/');
    return mockDays[date];
  }
  return getEmptyDayData(date);
}

export async function getFavoriteMeals(): Promise<FavoriteMeal[]> {
  await delay(50);
  return mockFavorites;
}

export async function addFavoriteMeal(meal: Omit<Meal, 'id'>): Promise<FavoriteMeal> {
    await delay(100);
    const newFavorite = { ...meal, id: `fav${Date.now()}` };
    // Avoid duplicates
    if (!mockFavorites.some(f => f.name.toLowerCase() === newFavorite.name.toLowerCase())) {
        mockFavorites.push(newFavorite);
    }
    revalidatePath('/');
    return newFavorite;
}

export async function copyYesterdayMeals(dateStr: string): Promise<void> {
    await delay(200);
    const today = new Date(dateStr);
    const yesterdayStr = format(subDays(today, 1), 'yyyy-MM-dd');
    
    const yesterdayData = mockDays[yesterdayStr];
    if (yesterdayData) {
        mockDays[dateStr] = {
            ...getEmptyDayData(dateStr),
            meals: JSON.parse(JSON.stringify(yesterdayData.meals)) // deep copy
        };
    }
    revalidatePath('/');
}

export async function getHistoricalData(endDate: Date): Promise<HistoricalData> {
    await delay(250);
    const data: HistoricalData = [];
    for (let i = 6; i >= 0; i--) {
        const date = subDays(startOfDay(endDate), i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayData = mockDays[dateStr];

        if (dayData) {
            const totals = Object.values(dayData.meals).flat().reduce((acc, meal) => {
                acc.calories += meal.calories;
                acc.protein += meal.protein;
                acc.carbs += meal.carbs;
                acc.fat += meal.fat;
                return acc;
            }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
            data.push({ date: dateStr, ...totals });
        } else {
             data.push({ date: dateStr, calories: 0, protein: 0, carbs: 0, fat: 0 });
        }
    }
    return data;
}
