'use client';

import { getDayData, getGoals, getFavoriteMeals, getHistoricalData } from '@/lib/actions';
import { Dashboard } from '@/components/dashboard';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import type { GoalSettings, DayData, FavoriteMeal, HistoricalData } from '@/lib/types';
import { FirebaseClientProvider, useFirebase, useUser } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';

function DashboardLoading() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground">
       <header className="sticky top-0 z-10 flex items-center justify-between bg-card/80 backdrop-blur-sm border-b p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 256 256"
                    className="h-6 w-6 text-primary"
                    >
                    <rect width="256" height="256" fill="none" />
                    <path
                        d="M128,24a104,104,0,1,0,104,104A104.2,104.2,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48-88a48,48,0,0,1-48,48Z"
                        fill="currentColor"
                    />
                </svg>
                <h1 className="text-xl font-bold tracking-tight">MacroTrack</h1>
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 md:p-8 grid gap-6 grid-cols-1 lg:grid-cols-3">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Skeleton className="h-[280px] w-full" />
            <Skeleton className="h-[480px] w-full" />
          </div>
          <div className="lg:col-span-1 flex flex-col gap-6">
            <Skeleton className="h-[250px] w-full" />
            <Skeleton className="h-[350px] w-full" />
            <Skeleton className="h-[400px] w-full" />
          </div>
      </main>
    </div>
  )
}

function App() {
  const { auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const [initialProps, setInitialProps] = useState<{
    initialDate: Date;
    initialGoals: GoalSettings;
    initialDayData: DayData;
    initialFavoriteMeals: FavoriteMeal[];
    initialHistoricalData: HistoricalData;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  useEffect(() => {
    if (user) {
      setIsLoading(true);
      const today = new Date();
      const todayStr = format(today, 'yyyy-MM-dd');
      
      Promise.all([
        getGoals(),
        getDayData(todayStr),
        getFavoriteMeals(),
        getHistoricalData(today)
      ]).then(([goals, dayData, favoriteMeals, historicalData]) => {
        setInitialProps({
          initialDate: today,
          initialGoals: goals,
          initialDayData: dayData,
          initialFavoriteMeals: favoriteMeals,
          initialHistoricalData: historicalData,
        });
        setIsLoading(false);
      });
    }
  }, [user]);

  if (isUserLoading || isLoading || !initialProps) {
    return <DashboardLoading />;
  }

  return (
    <Dashboard
      initialDate={initialProps.initialDate}
      initialGoals={initialProps.initialGoals}
      initialDayData={initialProps.initialDayData}
      initialFavoriteMeals={initialProps.initialFavoriteMeals}
      initialHistoricalData={initialProps.initialHistoricalData}
    />
  );
}


export default function Home() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return <DashboardLoading />;
  }
  
  return (
    <FirebaseClientProvider>
        <App />
    </FirebaseClientProvider>
  )
}