'use client';

import React from 'react';
import { Flame, Drumstick, Wheat, Droplets } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { GoalSettings } from '@/lib/types';

type MacroSummaryProps = {
  goals: GoalSettings;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
};

const MacroBar: React.FC<{
  name: string;
  Icon: React.ElementType;
  iconColor: string;
  total: number;
  goal: number;
  unit: string;
}> = ({ name, Icon, iconColor, total, goal, unit }) => {
  const progress = goal > 0 ? (total / goal) * 100 : 0;
  const remaining = Math.max(0, goal - total);

  const getProgressClass = (value: number) => {
    if (value > 100) return 'macro-progress-destructive';
    if (value >= 90) return 'macro-progress-warning';
    return '';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className={`h-5 w-5 ${iconColor}`} />
        <p className="font-medium">{name}</p>
      </div>
      <Progress value={progress} className={getProgressClass(progress)} />
      <div className="flex justify-between text-sm text-muted-foreground">
        <span>{Math.round(total)} / {goal} {unit}</span>
        <span>{Math.round(remaining)} {unit} remaining</span>
      </div>
    </div>
  );
};

const MacroSummary: React.FC<MacroSummaryProps> = ({ goals, totals }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Today's Summary</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-2">
        <MacroBar
          name="Calories"
          Icon={Flame}
          iconColor="text-orange-500"
          total={totals.calories}
          goal={goals.calories}
          unit="kcal"
        />
        <MacroBar
          name="Protein"
          Icon={Drumstick}
          iconColor="text-red-500"
          total={totals.protein}
          goal={goals.protein}
          unit="g"
        />
        <MacroBar
          name="Carbs"
          Icon={Wheat}
          iconColor="text-yellow-600"
          total={totals.carbs}
          goal={goals.carbs}
          unit="g"
        />
        <MacroBar
          name="Fat"
          Icon={Droplets}
          iconColor="text-blue-500"
          total={totals.fat}
          goal={goals.fat}
          unit="g"
        />
      </CardContent>
    </Card>
  );
};

export default MacroSummary;
