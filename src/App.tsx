import { useState, useEffect } from 'react';
import FitAIApp from './components/FitAIApp';

export default function App() {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('Uncaught error:', event.error);
      setHasError(true);
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background p-6 text-center">
        <h1 className="text-2xl font-bold text-destructive mb-4">¡Ups! Algo salió mal.</h1>
        <p className="text-muted-foreground mb-6">Hubo un error inesperado al cargar la aplicación.</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg"
        >
          Recargar Aplicación
        </button>
      </div>
    );
  }

  return (
    <div className="dark">
      <FitAIApp />
    </div>
  );
}

