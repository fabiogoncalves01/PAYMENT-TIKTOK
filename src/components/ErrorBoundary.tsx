import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends (React.Component as any) {
  constructor(props: any) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if ((this as any).state.hasError) {
      let errorMessage = 'Ocorreu um erro inesperado.';
      
      try {
        const parsed = JSON.parse((this as any).state.error?.message || '');
        if (parsed.error && parsed.error.includes('permission')) {
          errorMessage = 'Você não tem permissão para realizar esta ação ou acessar estes dados.';
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-[#0B0E14] text-white text-center">
          <h1 className="text-2xl font-bold mb-4 text-[#FE2C55]">Ops! Algo deu errado.</h1>
          <p className="text-[#94A3B8] mb-6">{errorMessage}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-[#FE2C55] rounded-lg font-bold hover:opacity-80 transition-opacity"
          >
            Recarregar Página
          </button>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
