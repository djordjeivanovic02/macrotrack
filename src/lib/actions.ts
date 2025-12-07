'use server';

import { revalidatePath } from 'next/cache';
import { format, subDays, startOfDay } from 'date-fns';
import { GoalSettings, DayData, FavoriteMeal, HistoricalData, Meal, MealType } from './types';
import { getFirestore, doc, getDoc, setDoc, collection, addDoc, deleteDoc, getDocs, query, where, writeBatch, Timestamp } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/server-init';

// This is a temporary user ID. In a real app, you'd get this from Firebase Auth.
const getUserId = () => 'anonymous-user'; 

async function getDb() {
  const { firestore } = initializeFirebase();
  return firestore;
}

// --- SERVER ACTIONS ---

export async function getGoals(): Promise<GoalSettings> {
  const db = await getDb();
  const userId = getUserId();
  const goalsDocRef = doc(db, 'users', userId, 'settings', 'goals');
  const goalsDoc = await getDoc(goalsDocRef);

  if (goalsDoc.exists()) {
    return goalsDoc.data() as GoalSettings;
  }
  
  // Default goals if none exist
  const defaultGoals: GoalSettings = {
    calories: 2500,
    protein: 180,
    carbs: 250,
    fat: 80,
  };
  await setDoc(goalsDocRef, defaultGoals);
  return defaultGoals;
}

export async function updateGoals(newGoals: GoalSettings): Promise<GoalSettings> {
  const db = await getDb();
  const userId = getUserId();
  const goalsDocRef = doc(db, 'users', userId, 'settings', 'goals');
  await setDoc(goalsDocRef, newGoals);
  revalidatePath('/');
  return newGoals;
}


function getDailyGoalId(date: string): string {
    return date;
}

export async function getDayData(date: string): Promise<DayData> {
  const db = await getDb();
  const userId = getUserId();
  const dailyGoalId = getDailyGoalId(date);
  const dailyGoalDocRef = doc(db, 'users', userId, 'dailyGoals', dailyGoalId);

  const mealsSnapshot = await getDocs(collection(dailyGoalDocRef, 'meals'));
  const meals: Record<MealType, Meal[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };

  mealsSnapshot.forEach(mealDoc => {
    const mealData = mealDoc.data() as Omit<Meal, 'id'> & { mealType: MealType };
    const meal = { ...mealData, id: mealDoc.id };
    if (meals[meal.mealType]) {
        meals[meal.mealType].push(meal);
    }
  });

  const goals = await getGoals();

  const dayData: DayData = {
    date: date,
    goals: goals,
    meals: meals,
  };

  return dayData;
}


export async function addMeal(date: string, mealType: MealType, meal: Omit<Meal, 'id'>): Promise<void> {
  const db = await getDb();
  const userId = getUserId();
  const dailyGoalId = getDailyGoalId(date);

  const dailyGoalDocRef = doc(db, 'users', userId, 'dailyGoals', dailyGoalId);
  const dailyGoalDoc = await getDoc(dailyGoalDocRef);

  if (!dailyGoalDoc.exists()) {
      await setDoc(dailyGoalDocRef, { 
          date: Timestamp.fromDate(startOfDay(new Date(date))),
          userId: userId 
      });
  }

  const mealsColRef = collection(dailyGoalDocRef, 'meals');
  await addDoc(mealsColRef, { ...meal, mealType });

  revalidatePath('/');
}

export async function deleteMeal(date: string, mealType: MealType, mealId: string): Promise<void> {
  const db = await getDb();
  const userId = getUserId();
  const dailyGoalId = getDailyGoalId(date);
  
  const mealDocRef = doc(db, 'users', userId, 'dailyGoals', dailyGoalId, 'meals', mealId);
  await deleteDoc(mealDocRef);
  
  revalidatePath('/');
}

export async function getFavoriteMeals(): Promise<FavoriteMeal[]> {
  const db = await getDb();
  const userId = getUserId();
  const favMealsColRef = collection(db, 'users', userId, 'favoriteMeals');
  const snapshot = await getDocs(favMealsColRef);
  
  const favorites: FavoriteMeal[] = [];
  snapshot.forEach(doc => {
    favorites.push({ ...(doc.data() as Omit<FavoriteMeal, 'id'>), id: doc.id });
  });
  
  return favorites;
}

export async function addFavoriteMeal(meal: Omit<Meal, 'id'>): Promise<FavoriteMeal> {
    const db = await getDb();
    const userId = getUserId();
    const favMealsColRef = collection(db, 'users', userId, 'favoriteMeals');

    // Avoid duplicates by name
    const q = query(favMealsColRef, where("name", "==", meal.name));
    const existing = await getDocs(q);
    if (!existing.empty) {
        // Already exists, just return it
        const doc = existing.docs[0];
        return { ...(doc.data() as Omit<FavoriteMeal, 'id'>), id: doc.id };
    }

    const docRef = await addDoc(favMealsColRef, meal);
    revalidatePath('/');
    return { ...meal, id: docRef.id };
}

export async function copyYesterdayMeals(dateStr: string): Promise<void> {
    const db = await getDb();
    const userId = getUserId();
    const today = startOfDay(new Date(dateStr));
    const yesterdayStr = format(subDays(today, 1), 'yyyy-MM-dd');
    
    const yesterdayGoalId = getDailyGoalId(yesterdayStr);
    const yesterdayMealsColRef = collection(db, 'users', userId, 'dailyGoals', yesterdayGoalId, 'meals');
    const yesterdayMealsSnapshot = await getDocs(yesterdayMealsColRef);

    if (!yesterdayMealsSnapshot.empty) {
        const todayGoalId = getDailyGoalId(dateStr);
        const todayGoalDocRef = doc(db, 'users', userId, 'dailyGoals', todayGoalId);
        const todayMealsColRef = collection(todayGoalDocRef, 'meals');

        // Check if today's goal doc exists, if not create it
        const todayGoalDoc = await getDoc(todayGoalDocRef);
        if (!todayGoalDoc.exists()) {
             await setDoc(todayGoalDocRef, { 
                date: Timestamp.fromDate(today),
                userId: userId 
            });
        }
        
        const batch = writeBatch(db);
        yesterdayMealsSnapshot.forEach(mealDoc => {
            const newMealRef = doc(todayMealsColRef); // Create new doc with new ID
            batch.set(newMealRef, mealDoc.data());
        });
        await batch.commit();
    }
    
    revalidatePath('/');
}

export async function getHistoricalData(endDate: Date): Promise<HistoricalData> {
    const db = await getDb();
    const userId = getUserId();
    const data: HistoricalData = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = subDays(startOfDay(endDate), i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dailyGoalId = getDailyGoalId(dateStr);
        const mealsColRef = collection(db, 'users', userId, 'dailyGoals', dailyGoalId, 'meals');
        const mealsSnapshot = await getDocs(mealsColRef);

        const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
        mealsSnapshot.forEach(mealDoc => {
            const meal = mealDoc.data() as Meal;
            totals.calories += meal.calories;
            totals.protein += meal.protein;
            totals.carbs += meal.carbs;
            totals.fat += meal.fat;
        });

        data.push({ date: dateStr, ...totals });
    }

    return data;
}
