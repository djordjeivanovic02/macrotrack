'use client';

import React from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from '@/components/ui/chart';
import type { HistoricalData } from '@/lib/types';
import { format } from 'date-fns';

const chartConfig = {
  calories: { label: 'Calories', color: 'hsl(var(--chart-1))' },
  protein: { label: 'Protein', color: 'hsl(var(--chart-2))' },
  carbs: { label: 'Carbs', color: 'hsl(var(--chart-3))' },
  fat: { label: 'Fat', color: 'hsl(var(--chart-4))' },
} satisfies ChartConfig;

type HistoricalChartProps = {
  data: HistoricalData;
};

const HistoricalChart: React.FC<HistoricalChartProps> = ({ data }) => {
    const formattedData = data.map(d => ({
        ...d,
        date: format(new Date(d.date), 'MMM d')
    }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Summary</CardTitle>
        <CardDescription>Your nutritional intake for the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="min-h-[250px] w-full">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={formattedData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                tickFormatter={(value) => value}
              />
              <YAxis tickLine={false} axisLine={false} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Bar dataKey="calories" fill="var(--color-calories)" radius={4} />
              <Bar dataKey="protein" fill="var(--color-protein)" radius={4} />
              <Bar dataKey="carbs" fill="var(--color-carbs)" radius={4} />
              <Bar dataKey="fat" fill="var(--color-fat)" radius={4} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
};

export default HistoricalChart;
