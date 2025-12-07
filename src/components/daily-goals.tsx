'use client';

import React, { useState, useTransition } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Flame, Drumstick, Wheat, Droplets, Pencil } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { updateGoals } from '@/lib/actions';
import type { GoalSettings } from '@/lib/types';
import { useFirestore, useUser } from '@/firebase';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc } from 'firebase/firestore';

const goalsSchema = z.object({
  calories: z.coerce.number().min(0, "Cannot be negative"),
  protein: z.coerce.number().min(0, "Cannot be negative"),
  carbs: z.coerce.number().min(0, "Cannot be negative"),
  fat: z.coerce.number().min(0, "Cannot be negative"),
});

type DailyGoalsProps = {
  goals: GoalSettings;
  onGoalsUpdate: (newGoals: GoalSettings) => void;
};

const DailyGoals: React.FC<DailyGoalsProps> = ({ goals, onGoalsUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof goalsSchema>>({
    resolver: zodResolver(goalsSchema),
    defaultValues: goals,
  });

  const onSubmit = (values: z.infer<typeof goalsSchema>) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to update goals.' });
        return;
    }
    startTransition(async () => {
        const goalsDocRef = doc(firestore, 'users', user.uid, 'settings', 'goals');
        setDocumentNonBlocking(goalsDocRef, values, { merge: true });
        onGoalsUpdate(values);
        toast({ title: 'Success', description: 'Your goals have been updated.' });
        setIsOpen(false);
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-medium">Daily Goals</CardTitle>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon">
              <Pencil className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Daily Goals</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="calories"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Calories (kcal)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="protein"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Protein (g)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="carbs"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Carbs (g)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fat"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fat (g)</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="secondary">Cancel</Button></DialogClose>
                  <Button type="submit" disabled={isPending}>Save Changes</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            <div>
              <p className="text-muted-foreground">Calories</p>
              <p className="font-semibold">{goals.calories.toLocaleString()} kcal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Drumstick className="h-5 w-5 text-red-500" />
            <div>
              <p className="text-muted-foreground">Protein</p>
              <p className="font-semibold">{goals.protein} g</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wheat className="h-5 w-5 text-yellow-500" />
            <div>
              <p className="text-muted-foreground">Carbs</p>
              <p className="font-semibold">{goals.carbs} g</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            <div>
              <p className="text-muted-foreground">Fat</p>
              <p className="font-semibold">{goals.fat} g</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DailyGoals;
