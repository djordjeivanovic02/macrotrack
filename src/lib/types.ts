export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType: MealType;
}

export interface FavoriteMeal extends Omit<Meal, 'id' | 'mealType'> {
    id: string;
}

export interface GoalSettings {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DayData {
  date: string; // YYYY-MM-DD
  goals: GoalSettings;
  meals: {
    [key in MealType]: Meal[];
  };
}

export type HistoricalDataPoint = {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export type HistoricalData = HistoricalDataPoint[];

export interface UserProfile {
    id: string;
    email?: string;
    name?: string;
}
