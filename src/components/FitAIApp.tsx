import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Send, Bot, User, Loader2, Dumbbell, Utensils, LayoutDashboard, Settings as SettingsIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Separator } from './ui/separator';
import { UserProfile, Message, WorkoutPlan, NutritionAdvice } from '../types';
import { chatWithAI, generateWorkout, generateNutrition } from '../services/gemini';

export default function FitAIApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: '¡Hola! Soy FitAI, tu asistente personal de fitness. Para empezar, ¿cuáles son tus objetivos y qué edad tienes?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workout, setWorkout] = useState<WorkoutPlan | null>(null);
  const [nutrition, setNutrition] = useState<NutritionAdvice | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatWithAI([...messages, userMessage], profile || undefined);
      setMessages(prev => [...prev, { role: 'assistant', content: response || 'Lo siento, hubo un error.' }]);
      
      // Heuristic to detect if we should generate a plan
      if (input.toLowerCase().includes('plan') || input.toLowerCase().includes('rutina') || input.toLowerCase().includes('dieta')) {
        if (profile) {
          if (input.toLowerCase().includes('rutina')) {
            const newWorkout = await generateWorkout(profile);
            setWorkout(newWorkout);
            setMessages(prev => [...prev, { role: 'assistant', content: '¡He generado una nueva rutina para ti! Puedes verla en la pestaña de Entrenamiento.', type: 'workout', data: newWorkout }]);
          }
          if (input.toLowerCase().includes('dieta') || input.toLowerCase().includes('nutrición')) {
            const newNutrition = await generateNutrition(profile);
            setNutrition(newNutrition);
            setMessages(prev => [...prev, { role: 'assistant', content: 'He preparado tus consejos de nutrición. Revisa la pestaña de Nutrición.', type: 'nutrition', data: newNutrition }]);
          }
        } else {
          setMessages(prev => [...prev, { role: 'assistant', content: 'Para crear un plan personalizado, necesito conocerte mejor. Por favor, dime tu edad, peso, altura y nivel de fitness.' }]);
        }
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Hubo un problema al procesar tu solicitud.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Mock profile setup for demo if user provides info
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'user' && !profile) {
      // Simple regex to extract some info for demo purposes
      const ageMatch = lastMessage.content.match(/(\d+)\s*años/i);
      const weightMatch = lastMessage.content.match(/(\d+)\s*kg/i);
      const heightMatch = lastMessage.content.match(/(\d+)\s*cm/i);
      
      if (ageMatch || weightMatch || heightMatch) {
        setProfile(prev => ({
          age: ageMatch ? parseInt(ageMatch[1]) : (prev?.age || 25),
          weight: weightMatch ? parseInt(weightMatch[1]) : (prev?.weight || 70),
          height: heightMatch ? parseInt(heightMatch[1]) : (prev?.height || 175),
          goal: prev?.goal || 'mejorar físico',
          fitnessLevel: prev?.fitnessLevel || 'beginner',
          activityLevel: prev?.activityLevel || 'moderate'
        }));
      }
    }
  }, [messages, profile]);

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
            <Dumbbell className="text-primary-foreground w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">FitAI <span className="text-primary">Assistant</span></h1>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Tu mejor versión</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {profile && (
            <Badge variant="outline" className="border-primary/30 text-primary">
              Nivel: {profile.fitnessLevel}
            </Badge>
          )}
          <Avatar className="border-2 border-primary/20">
            <AvatarImage src="https://picsum.photos/seed/user/100/100" />
            <AvatarFallback>UC</AvatarFallback>
          </Avatar>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <nav className="w-20 md:w-64 border-r bg-card/30 flex flex-col py-6">
          <div className="flex-1 space-y-2 px-4">
            <NavButton 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')}
              icon={<LayoutDashboard size={20} />}
              label="Dashboard"
            />
            <NavButton 
              active={activeTab === 'chat'} 
              onClick={() => setActiveTab('chat')}
              icon={<Bot size={20} />}
              label="Asistente IA"
            />
            <NavButton 
              active={activeTab === 'workout'} 
              onClick={() => setActiveTab('workout')}
              icon={<Dumbbell size={20} />}
              label="Entrenamiento"
            />
            <NavButton 
              active={activeTab === 'nutrition'} 
              onClick={() => setActiveTab('nutrition')}
              icon={<Utensils size={20} />}
              label="Nutrición"
            />
          </div>
          <div className="px-4">
            <Separator className="my-4 opacity-50" />
            <NavButton 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')}
              icon={<SettingsIcon size={20} />}
              label="Ajustes"
            />
          </div>
        </nav>

        {/* View Area */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="p-6 h-full overflow-y-auto space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Ejercicios en Rutina</CardTitle>
                      <CardDescription className="text-3xl font-bold text-foreground">
                        {workout ? workout.exercises.length : 0} <span className="text-sm font-normal text-muted-foreground">movimientos</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-1">
                        {workout ? workout.exercises.map((_, i) => (
                          <div key={i} className="h-2 flex-1 rounded-full bg-primary" />
                        )) : (
                          <div className="h-2 w-full rounded-full bg-muted" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Objetivo Calórico</CardTitle>
                      <CardDescription className="text-3xl font-bold text-foreground">
                        {nutrition ? nutrition.dailyCalories : '---'} <span className="text-sm font-normal text-muted-foreground">kcal</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-orange-500 transition-all duration-500" 
                          style={{ width: nutrition ? '100%' : '0%' }} 
                        />
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Dificultad Plan</CardTitle>
                      <CardDescription className="text-xl font-bold text-foreground capitalize">
                        {workout ? workout.difficulty : 'Sin plan'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button 
                        variant="outline" 
                        className="w-full border-primary/50 hover:bg-primary/10" 
                        onClick={() => setActiveTab(workout ? 'workout' : 'chat')}
                      >
                        {workout ? 'Ver Rutina' : 'Generar Rutina'}
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="md:col-span-2">
                    <CardHeader>
                      <CardTitle>Tu Resumen de FitAI</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {!profile ? (
                        <div className="text-center py-12 space-y-4">
                          <Bot className="w-12 h-12 text-primary mx-auto opacity-50" />
                          <p className="text-muted-foreground">Habla con el asistente para configurar tu perfil y recibir planes.</p>
                          <Button onClick={() => setActiveTab('chat')}>Empezar Chat</Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-primary/20 rounded-lg text-primary">
                                <Dumbbell size={20} />
                              </div>
                              <div>
                                <p className="font-medium">Rutina Actual</p>
                                <p className="text-sm text-muted-foreground">{workout?.title || 'No generada aún'}</p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('workout')}>Detalles</Button>
                          </div>
                          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-orange-500/20 rounded-lg text-orange-500">
                                <Utensils size={20} />
                              </div>
                              <div>
                                <p className="font-medium">Plan Nutricional</p>
                                <p className="text-sm text-muted-foreground">{nutrition ? `${nutrition.dailyCalories} kcal diarias` : 'No generado aún'}</p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => setActiveTab('nutrition')}>Detalles</Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}

            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col"
              >
                <div className="flex-1 min-h-0">
                  <ScrollArea className="h-full w-full">
                    <div className="max-w-3xl mx-auto p-6 space-y-6">
                      {messages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === 'assistant' ? 'justify-start' : 'justify-end'}`}>
                          <div className={`flex gap-3 max-w-[85%] ${m.role === 'assistant' ? 'flex-row' : 'flex-row-reverse'}`}>
                            <Avatar className="w-8 h-8 mt-1 shrink-0">
                              {m.role === 'assistant' ? (
                                <>
                                  <AvatarImage src="" />
                                  <AvatarFallback className="bg-primary text-primary-foreground"><Bot size={16} /></AvatarFallback>
                                </>
                              ) : (
                                <>
                                  <AvatarImage src="https://picsum.photos/seed/user/100/100" />
                                  <AvatarFallback>U</AvatarFallback>
                                </>
                              )}
                            </Avatar>
                            <div className={`p-4 rounded-2xl ${m.role === 'assistant' ? 'bg-card border' : 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'}`}>
                              <div className="prose prose-sm dark:prose-invert max-w-none">
                                <ReactMarkdown>{m.content}</ReactMarkdown>
                              </div>
                              {m.type === 'workout' && (
                                <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setActiveTab('workout')}>
                                  Ver Rutina Generada
                                </Button>
                              )}
                              {m.type === 'nutrition' && (
                                <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setActiveTab('nutrition')}>
                                  Ver Plan Nutricional
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div className="flex gap-3 items-center text-muted-foreground animate-pulse">
                            <Bot size={20} />
                            <span className="text-sm">FitAI está pensando...</span>
                          </div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </ScrollArea>
                </div>
                <div className="p-4 border-t bg-card/50 backdrop-blur-sm shrink-0">
                  <div className="max-w-3xl mx-auto flex gap-2">
                    <Input 
                      placeholder="Pregunta sobre tu rutina, dieta o progreso..." 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      className="bg-background/50"
                    />
                    <Button onClick={handleSend} disabled={isLoading} className="shadow-lg shadow-primary/20">
                      {isLoading ? <Loader2 className="animate-spin" /> : <Send size={18} />}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'workout' && (
              <motion.div 
                key="workout"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-6 h-full overflow-y-auto"
              >
                {!workout ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <Dumbbell className="w-16 h-16 text-primary opacity-20" />
                    <h2 className="text-2xl font-bold">No tienes una rutina activa</h2>
                    <p className="text-muted-foreground max-w-md">Pide a FitAI que te genere una rutina personalizada basada en tus objetivos.</p>
                    <Button onClick={() => setActiveTab('chat')}>Ir al Chat</Button>
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto space-y-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                      <div>
                        <Badge className="mb-2">{workout.difficulty.toUpperCase()}</Badge>
                        <h2 className="text-4xl font-black tracking-tight uppercase italic">{workout.title}</h2>
                        <p className="text-muted-foreground mt-2">{workout.description}</p>
                      </div>
                      <div className="flex gap-4">
                        <div className="text-center px-4 py-2 bg-card rounded-xl border">
                          <p className="text-xs text-muted-foreground uppercase font-bold">Duración</p>
                          <p className="text-xl font-bold">{workout.duration}</p>
                        </div>
                        <div className="text-center px-4 py-2 bg-card rounded-xl border">
                          <p className="text-xs text-muted-foreground uppercase font-bold">Ejercicios</p>
                          <p className="text-xl font-bold">{workout.exercises.length}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {workout.exercises.map((ex, i) => (
                        <Card key={i} className="group hover:border-primary/50 transition-colors overflow-hidden">
                          <div className="flex flex-col md:flex-row">
                            <div className="w-full md:w-48 h-48 bg-muted relative shrink-0">
                              <img 
                                src={`https://picsum.photos/seed/${ex.name}/400/400`} 
                                alt={ex.name}
                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                                <Badge variant="secondary" className="bg-primary/90 text-primary-foreground">{ex.category}</Badge>
                              </div>
                            </div>
                            <div className="flex-1 p-6 flex flex-col justify-between">
                              <div>
                                <div className="flex justify-between items-start">
                                  <h3 className="text-xl font-bold">{ex.name}</h3>
                                  <div className="flex gap-3 text-sm font-mono">
                                    <span className="text-primary">{ex.sets} Sets</span>
                                    <span className="text-muted-foreground">|</span>
                                    <span>{ex.reps} Reps</span>
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{ex.instructions}</p>
                              </div>
                              <div className="mt-4 flex gap-2">
                                <a 
                                  href={ex.videoUrl || `https://www.youtube.com/results?search_query=how+to+do+${ex.name}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                                >
                                  Ver Video Guía
                                </a>
                                <Badge variant="outline" className="ml-auto">Descanso: {ex.rest}</Badge>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'nutrition' && (
              <motion.div 
                key="nutrition"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="p-6 h-full overflow-y-auto"
              >
                {!nutrition ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <Utensils className="w-16 h-16 text-orange-500 opacity-20" />
                    <h2 className="text-2xl font-bold">Sin plan de nutrición</h2>
                    <p className="text-muted-foreground max-w-md">FitAI puede calcular tus macros y sugerir comidas basadas en tus objetivos físicos.</p>
                    <Button onClick={() => setActiveTab('chat')} className="bg-orange-500 hover:bg-orange-600">Ir al Chat</Button>
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto space-y-8">
                    <div className="text-center space-y-2">
                      <h2 className="text-4xl font-black italic uppercase tracking-tighter">Tu Plan de <span className="text-orange-500">Combustible</span></h2>
                      <p className="text-muted-foreground">Optimizado para tu objetivo: {profile?.goal}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <Card className="bg-orange-500/10 border-orange-500/20 text-center p-6">
                        <p className="text-xs uppercase font-bold text-orange-500">Calorías</p>
                        <p className="text-3xl font-black">{nutrition.dailyCalories}</p>
                      </Card>
                      <Card className="text-center p-6">
                        <p className="text-xs uppercase font-bold text-blue-500">Proteína</p>
                        <p className="text-3xl font-black">{nutrition.macros.protein}g</p>
                      </Card>
                      <Card className="text-center p-6">
                        <p className="text-xs uppercase font-bold text-green-500">Carbos</p>
                        <p className="text-3xl font-black">{nutrition.macros.carbs}g</p>
                      </Card>
                      <Card className="text-center p-6">
                        <p className="text-xs uppercase font-bold text-yellow-500">Grasas</p>
                        <p className="text-3xl font-black">{nutrition.macros.fats}g</p>
                      </Card>
                    </div>

                    <Tabs defaultValue="meals" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="meals">Sugerencias de Comidas</TabsTrigger>
                        <TabsTrigger value="tips">Consejos Pro</TabsTrigger>
                      </TabsList>
                      <TabsContent value="meals" className="mt-6 space-y-4">
                        <MealCard title="Desayuno" content={nutrition.suggestedMeals.breakfast} icon="🍳" />
                        <MealCard title="Almuerzo" content={nutrition.suggestedMeals.lunch} icon="🥗" />
                        <MealCard title="Cena" content={nutrition.suggestedMeals.dinner} icon="🍗" />
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-lg">Snacks Saludables</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                              {nutrition.suggestedMeals.snacks.map((s, i) => <li key={i}>{s}</li>)}
                            </ul>
                          </CardContent>
                        </Card>
                      </TabsContent>
                      <TabsContent value="tips" className="mt-6">
                        <Card>
                          <CardContent className="pt-6 space-y-4">
                            {nutrition.tips.map((tip, i) => (
                              <div key={i} className="flex gap-3 items-start">
                                <div className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-500 flex items-center justify-center shrink-0 text-xs font-bold">
                                  {i + 1}
                                </div>
                                <p className="text-muted-foreground">{tip}</p>
                              </div>
                            ))}
                          </CardContent>
                        </Card>
                      </TabsContent>
                    </Tabs>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
        active 
          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20' 
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      <div className={`${active ? 'scale-110' : 'group-hover:scale-110'} transition-transform`}>
        {icon}
      </div>
      <span className="font-medium text-sm hidden md:block">{label}</span>
      {active && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground hidden md:block" />}
    </button>
  );
}

function MealCard({ title, content, icon }: { title: string, content: string, icon: string }) {
  return (
    <Card className="overflow-hidden border-l-4 border-l-orange-500">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{icon}</span>
          <CardTitle className="text-lg">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{content}</p>
      </CardContent>
    </Card>
  );
}
