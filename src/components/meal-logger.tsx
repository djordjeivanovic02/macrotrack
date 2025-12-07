'use client';

import React, { useState, useTransition } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, Star, Sunrise, Sun, Moon, Cookie } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import { addMeal, deleteMeal, addFavoriteMeal } from '@/lib/actions';
import type { Meal, MealType, FavoriteMeal } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';
import { useUser, useFirestore } from '@/firebase';
import { doc, collection, addDoc, deleteDoc, setDoc, getDoc, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { startOfDay } from 'date-fns';
import { addDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';


type MealLoggerProps = {
  meals: Record<MealType, Meal[]>;
  date: string;
  favoriteMeals: FavoriteMeal[];
  onMealUpdate: () => void;
};

const mealSchema = z.object({
  name: z.string().min(1, 'Meal name is required'),
  calories: z.coerce.number().min(0, "Cannot be negative"),
  protein: z.coerce.number().min(0, "Cannot be negative"),
  carbs: z.coerce.number().min(0, "Cannot be negative"),
  fat: z.coerce.number().min(0, "Cannot be negative"),
});

const mealTypes: { name: MealType; icon: React.ElementType }[] = [
  { name: 'breakfast', icon: Sunrise },
  { name: 'lunch', icon: Sun },
  { name: 'dinner', icon: Moon },
  { name: 'snack', icon: Cookie },
];

const MealList: React.FC<{
  meals: Meal[];
  mealType: MealType;
  date: string;
  onMealUpdate: () => void;
}> = ({ meals, mealType, date, onMealUpdate }) => {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const getDailyGoalId = (d: string) => d;

  const handleDelete = (mealId: string) => {
    if (!user) return;
    startTransition(async () => {
        const dailyGoalId = getDailyGoalId(date);
        const mealDocRef = doc(firestore, 'users', user.uid, 'dailyGoals', dailyGoalId, 'meals', mealId);
        deleteDocumentNonBlocking(mealDocRef);
        // onMealUpdate will be handled by real-time listener
        toast({ title: 'Meal deleted' });
    });
  };

  const handleAddFavorite = (meal: Meal) => {
    if (!user) return;
    startTransition(async () => {
        const { id, ...mealData } = meal;
        const favMealData = {
          name: mealData.name,
          calories: mealData.calories,
          protein: mealData.protein,
          carbs: mealData.carbs,
          fat: mealData.fat
        };
        const favMealsColRef = collection(firestore, 'users', user.uid, 'favoriteMeals');
        
        const q = query(favMealsColRef, where("name", "==", favMealData.name));
        const existing = await getDocs(q);
        
        if (existing.empty) {
            addDocumentNonBlocking(favMealsColRef, favMealData);
            toast({ title: 'Added to favorites' });
        } else {
            toast({ title: 'Already a favorite' });
        }
    });
  };

  if (meals.length === 0) {
    return <div className="text-center text-muted-foreground py-10">No meals logged for {mealType}.</div>;
  }

  return (
    <div className="space-y-4">
      {meals.map((meal) => (
        <Card key={meal.id} className="flex justify-between items-center p-2 sm:p-4">
          <div>
            <p className="font-semibold text-sm sm:text-base">{meal.name}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {meal.calories}kcal &bull; P:{meal.protein}g C:{meal.carbs}g F:{meal.fat}g
            </p>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => handleAddFavorite(meal)} disabled={isPending}>
              <Star className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(meal.id)} disabled={isPending}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
};

const AddMealDialog: React.FC<{ 
    mealType: MealType; 
    date: string; 
    favoriteMeals: FavoriteMeal[];
    onMealUpdate: () => void;
}> = ({ mealType, date, favoriteMeals, onMealUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof mealSchema>>({
    resolver: zodResolver(mealSchema),
    defaultValues: { name: '', calories: 0, protein: 0, carbs: 0, fat: 0 },
  });

  const onFavoriteSelect = (mealId: string) => {
    const selectedMeal = favoriteMeals.find(m => m.id === mealId);
    if(selectedMeal) {
        form.reset(selectedMeal);
    }
  }

  const getDailyGoalId = (d: string) => d;

  const onSubmit = (values: z.infer<typeof mealSchema>) => {
    if (!user) return;
    startTransition(async () => {
        try {
            const dailyGoalId = getDailyGoalId(date);
            const dailyGoalDocRef = doc(firestore, 'users', user.uid, 'dailyGoals', dailyGoalId);
            
            // Ensure daily goal document exists
            const dailyGoalDoc = await getDoc(dailyGoalDocRef);
            if (!dailyGoalDoc.exists()) {
                setDocumentNonBlocking(dailyGoalDocRef, {
                    date: Timestamp.fromDate(startOfDay(new Date(date))),
                    userId: user.uid 
                }, { merge: true });
            }

            const mealsColRef = collection(dailyGoalDocRef, 'meals');
            addDocumentNonBlocking(mealsColRef, { ...values, mealType });

            toast({ title: 'Meal added' });
            setIsOpen(false);
            form.reset();
        } catch (error) {
            // This will be caught by the non-blocking-updates handler
        }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if(!open) form.reset(); }}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Meal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add {mealType.charAt(0).toUpperCase() + mealType.slice(1)}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Select onValueChange={onFavoriteSelect}>
                <SelectTrigger>
                    <SelectValue placeholder="Select from favorites" />
                </SelectTrigger>
                <SelectContent>
                    {favoriteMeals.map(meal => (
                        <SelectItem key={meal.id} value={meal.id}>{meal.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )}/>
            <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="calories" render={({ field }) => (
                    <FormItem><FormLabel>Calories</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField control={form.control} name="protein" render={({ field }) => (
                    <FormItem><FormLabel>Protein (g)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField control={form.control} name="carbs" render={({ field }) => (
                    <FormItem><FormLabel>Carbs (g)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <FormField control={form.control} name="fat" render={({ field }) => (
                    <FormItem><FormLabel>Fat (g)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="secondary">Cancel</Button></DialogClose>
              <Button type="submit" disabled={isPending}>Add Meal</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};


const MealLogger: React.FC<MealLoggerProps> = ({ meals, date, favoriteMeals, onMealUpdate }) => {
  const [activeTab, setActiveTab] = useState<MealType>('breakfast');

  return (
    <Card className="overflow-hidden">
      <Tabs defaultValue={activeTab} onValueChange={(value) => setActiveTab(value as MealType)} className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 rounded-none h-auto">
          {mealTypes.map(({ name, icon: Icon }) => (
            <TabsTrigger key={name} value={name} className="flex-col gap-1.5 h-16 rounded-none data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary">
              <Icon className="h-5 w-5" />
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </TabsTrigger>
          ))}
        </TabsList>
        {mealTypes.map(({ name }) => (
          <TabsContent key={name} value={name}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{name.charAt(0).toUpperCase() + name.slice(1)}</CardTitle>
              <AddMealDialog mealType={name} date={date} favoriteMeals={favoriteMeals} onMealUpdate={onMealUpdate} />
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <MealList meals={meals[name] || []} mealType={name} date={date} onMealUpdate={onMealUpdate} />
              </ScrollArea>
            </CardContent>
          </TabsContent>
        ))}
      </Tabs>
    </Card>
  );
};

export default MealLogger;
