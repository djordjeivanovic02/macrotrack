import { getDayData, getGoals, getFavoriteMeals, getHistoricalData } from '@/lib/actions';
import { Dashboard } from '@/components/dashboard';
import { format } from 'date-fns';

export default async function Home() {
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  
  const [goals, dayData, favoriteMeals, historicalData] = await Promise.all([
    getGoals(),
    getDayData(todayStr),
    getFavoriteMeals(),
    getHistoricalData(today)
  ]);

  return (
    <Dashboard
      initialDate={today}
      initialGoals={goals}
      initialDayData={dayData}
      initialFavoriteMeals={favoriteMeals}
      initialHistoricalData={historicalData}
    />
  );
}
