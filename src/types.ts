export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  rest: string;
  instructions: string;
  videoUrl?: string;
  category: 'strength' | 'cardio' | 'flexibility' | 'hiit';
}

export interface WorkoutPlan {
  title: string;
  description: string;
  exercises: Exercise[];
  duration: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface NutritionAdvice {
  dailyCalories: number;
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };
  tips: string[];
  suggestedMeals: {
    breakfast: string;
    lunch: string;
    dinner: string;
    snacks: string[];
  };
}

export interface UserProfile {
  age: number;
  weight: number;
  height: number;
  goal: string;
  fitnessLevel: 'beginner' | 'intermediate' | 'advanced';
  activityLevel: 'sedentary' | 'moderate' | 'active';
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: 'text' | 'workout' | 'nutrition';
  data?: any;
}
