'use server';

import { revalidatePath } from 'next/cache';
import { format, subDays, startOfDay } from 'date-fns';
import { GoalSettings, DayData, FavoriteMeal, HistoricalData, Meal, MealType } from './types';
import { getFirestore, doc, getDoc, setDoc, collection, addDoc, deleteDoc, getDocs, query, where, writeBatch, Timestamp, Firestore } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/server-init';
import { getAuth } from 'firebase/auth';

// This is a temporary user ID. In a real app, you'd get this from Firebase Auth.
const getUserId = () => {
    // This is a placeholder. In a real server-side scenario with authentication,
    // you would get the user ID from the session or token.
    // Since we are moving to client-side logic, this will become less relevant.
    return 'anonymous-user'; 
}

async function getDb() {
  const { firestore } = initializeFirebase();
  return firestore;
}

// --- SERVER ACTIONS ---
// Note: Many of these will be replaced by client-side logic.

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
  // This write should be done on the client on first load.
  // await setDoc(goalsDocRef, defaultGoals); 
  return defaultGoals;
}

export async function updateGoals(userId: string, newGoals: GoalSettings): Promise<GoalSettings> {
  const db = await getDb();
  const goalsDocRef = doc(db, 'users', userId, 'settings', 'goals');
  await setDoc(goalsDocRef, newGoals, { merge: true });
  revalidatePath('/');
  return newGoals;
}


function getDailyGoalId(date: string): string {
    return date;
}

export async function addMeal(userId: string, date: string, mealType: MealType, meal: Omit<Meal, 'id' | 'mealType'>): Promise<void> {
    const db = await getDb();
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

export async function deleteMeal(userId: string, date: string, mealId: string): Promise<void> {
    const db = await getDb();
    const dailyGoalId = getDailyGoalId(date);
    
    const mealDocRef = doc(db, 'users', userId, 'dailyGoals', dailyGoalId, 'meals', mealId);
    await deleteDoc(mealDocRef);
    
    revalidatePath('/');
}

export async function addFavoriteMeal(userId: string, meal: Omit<FavoriteMeal, 'id'>): Promise<FavoriteMeal> {
    const db = await getDb();
    const favMealsColRef = collection(db, 'users', userId, 'favoriteMeals');

    const q = query(favMealsColRef, where("name", "==", meal.name));
    const existing = await getDocs(q);
    if (!existing.empty) {
        const doc = existing.docs[0];
        return { ...(doc.data() as Omit<FavoriteMeal, 'id'>), id: doc.id };
    }

    const docRef = await addDoc(favMealsColRef, meal);
    revalidatePath('/');
    return { ...meal, id: docRef.id };
}


export async function copyYesterdayMeals(dateStr: string): Promise<void> {
    const db = await getDb();
    // This needs a user ID to work correctly.
    // For now, it will fail if not run on behalf of a specific user.
    // We will assume a user context is passed in a real scenario.
    // const userId = getUserId(); 
    const userId = "anonymous-user"; // Hardcoding for now, should come from auth
    
    const today = startOfDay(new Date(dateStr));
    const yesterdayStr = format(subDays(today, 1), 'yyyy-MM-dd');
    
    const yesterdayGoalId = getDailyGoalId(yesterdayStr);
    const yesterdayMealsColRef = collection(db, 'users', userId, 'dailyGoals', yesterdayGoalId, 'meals');
    const yesterdayMealsSnapshot = await getDocs(yesterdayMealsColRef);

    if (!yesterdayMealsSnapshot.empty) {
        const todayGoalId = getDailyGoalId(dateStr);
        const todayGoalDocRef = doc(db, 'users', userId, 'dailyGoals', todayGoalId);
        const todayMealsColRef = collection(todayGoalDocRef, 'meals');

        const todayGoalDoc = await getDoc(todayGoalDocRef);
        if (!todayGoalDoc.exists()) {
             await setDoc(todayGoalDocRef, { 
                date: Timestamp.fromDate(today),
                userId: userId 
            });
        }
        
        const batch = writeBatch(db);
        yesterdayMealsSnapshot.forEach(mealDoc => {
            const newMealRef = doc(todayMealsColRef);
            batch.set(newMealRef, mealDoc.data());
        });
        await batch.commit();
    }
    
    revalidatePath('/');
}

export async function getHistoricalData(endDate: Date): Promise<HistoricalData> {
    const db = await getDb();
    // This also needs a user context
    const userId = "anonymous-user"; // Hardcoding for now
    const data: HistoricalData = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = subDays(startOfDay(endDate), i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dailyGoalId = getDailyGoalId(dateStr);
        const mealsColRef = collection(db, 'users', userId, 'dailyGoals', dailyGoalId, 'meals');
        
        let mealsSnapshot;
        try {
            mealsSnapshot = await getDocs(mealsColRef);
        } catch (e) {
            // If a daily goal doesn't exist, just skip it.
            console.log(`No data for ${dateStr}, continuing...`);
            mealsSnapshot = { empty: true, forEach: () => {} };
        }


        const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
        if (!mealsSnapshot.empty) {
            mealsSnapshot.forEach(mealDoc => {
                const meal = mealDoc.data() as Meal;
                totals.calories += meal.calories;
                totals.protein += meal.protein;
                totals.carbs += meal.carbs;
                totals.fat += meal.fat;
            });
        }

        data.push({ date: dateStr, ...totals });
    }

    return data;
}

// Client-side version of getHistoricalData
export async function getHistoricalDataClient(
  db: Firestore,
  userId: string,
  endDate: Date
): Promise<HistoricalData> {
  const data: HistoricalData = [];

  for (let i = 6; i >= 0; i--) {
    const date = subDays(startOfDay(endDate), i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const dailyGoalId = getDailyGoalId(dateStr);
    const mealsColRef = collection(db, 'users', userId, 'dailyGoals', dailyGoalId, 'meals');

    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    try {
      const mealsSnapshot = await getDocs(mealsColRef);
      if (!mealsSnapshot.empty) {
        mealsSnapshot.forEach(mealDoc => {
          const meal = mealDoc.data() as Meal;
          totals.calories += meal.calories;
          totals.protein += meal.protein;
          totals.carbs += meal.carbs;
          totals.fat += meal.fat;
        });
      }
    } catch (e) {
      console.error(`Could not fetch data for ${dateStr}:`, e);
      // In case of permissions error on a specific day, we still want to show other days
    }
    
    data.push({ date: dateStr, ...totals });
  }

  return data;
}
