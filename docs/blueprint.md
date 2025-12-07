# **App Name**: MacroTrack

## Core Features:

- Daily Goal Definition: Allow users to set daily calorie and macro goals (protein, carbs, fat). Stored in Firestore.
- Meal Logging: Enable users to log meals (breakfast, lunch, dinner, snack) with meal name, calories, protein, carbs, and fat. Stored in Firestore.
- Automated Calculations: Automatically calculate total calories and macros for the day based on logged meals.  Show remaining amounts and progress bars with color indicators (green, orange, red).
- Historical Data Tracking: Implement a calendar/date picker to view previous days' data, including daily stats and charts for calorie and macro intake over time. Data comes from Firestore.
- Meal Cloning: Add a button to copy meals from the previous day to simplify logging.
- Favorite Meals: Let user create and store a list of frequently consumed meals for easier selection
- Nutritional Insight Tool: AI tool provides customized food recommendations and macro adjustments based on the user's dietary preferences, historical data, and fitness goals. These suggestions could inform choices about meal composition.

## Style Guidelines:

- Primary color: Calm blue (#64B5F6) for a professional feel.
- Background color: Light grey (#F0F4F7) to create a clean and minimal dashboard.
- Accent color: Complementary orange (#FFA726) for progress bars and call to action elements.
- Body and headline font: 'Inter' (sans-serif) for a modern, readable UI.
- Use minimalist icons to represent meal types and macronutrients.
- Implement a dashboard layout with clear sections for goals, meal logging, daily stats, and historical data.
- Subtle animations and transitions to enhance user experience.