// =============================================================================
// COMPONENTE REGISTER BUTTON - Module 4: Event Pass
// =============================================================================
// Botón para registrarse en un evento con actualización optimista.
//
// ## useOptimistic (React 19)
// Este hook permite actualizar la UI inmediatamente antes de que
// la operación del servidor complete. Si falla, React revierte
// automáticamente al estado anterior.
//
// ## Patrón de Actualización Optimista
// 1. Usuario hace clic
// 2. UI se actualiza inmediatamente (optimistic)
// 3. Server Action se ejecuta
// 4. Si falla, UI se revierte automáticamente
// 5. Si éxito, estado se confirma
// =============================================================================

'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { registerForEventAction } from '@/actions/eventActions';
import { Loader2, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface RegisterButtonProps {
  eventId: string;
  availableSpots: number;
  isAvailable: boolean;
}

/**
 * Botón de registro con actualización optimista.
 *
 * ## Flujo
 * 1. Al hacer clic, `addOptimistic` actualiza spots inmediatamente (-1)
 * 2. `startTransition` inicia la Server Action
 * 3. Mientras pending=true, mostramos spinner
 * 4. Si falla, React revierte automáticamente
 */
export function RegisterButton({
  eventId,
  availableSpots,
  isAvailable,
}: RegisterButtonProps): React.ReactElement {
  /**
   * useTransition permite marcar actualizaciones como no urgentes.
   * isPending indica si hay una transición en progreso.
   */
  const [isPending, startTransition] = useTransition();
  const [isRegisteredServer, setIsRegisteredServer] = useState(false);  

  /**
   * useOptimistic crea un estado optimista.
   *
   * @param initialValue - Valor inicial (plazas disponibles)
   * @param reducer - Función que calcula el nuevo valor optimista
   */
  const [optimisticState, addOptimistic] = useOptimistic(
    { spots: availableSpots, registered: isRegisteredServer},
    (state, action: 'register') => {
      if (action == 'register'){
        return{
          spots: Math.max(0, state.spots - 1),
          registered: true,
        };
      }
      return state;
    }
  );

  // Estado derivado
  const canRegister = isAvailable && optimisticState.spots > 0 && !optimisticState.registered;

  /**
   * Handler del registro.
   */
  function handleRegister() {
    startTransition(async () => {
      // 1. Ejecutar actualización optimista inmediata (cambia la UI al instante)
      addOptimistic('register');

      // 2. Ejecutar la Server Action
      const result = await registerForEventAction(eventId);

      // 3. Manejar la respuesta real
      if (result.success) {
        setIsRegisteredServer(true); // Confirmamos el estado real
        toast.success(result.message); // Mensaje de éxito
      } else {
        // Si falla, al terminar la transición React revierte automáticamente
        // 'optimisticState' a los valores reales ('availableSpots' original).
        toast.error(result.message);
      }
    });
  }

  // Si ya se registró (optimísticamente)
  if (optimisticState.registered) {
    return (
      <div className="space-y-2 w-full">
        <Button variant="secondary" disabled className="w-full gap-2">
          <CheckCircle className="h-4 w-4 text-green-500" />
          ¡Registrado!
        </Button>
        <p className="text-sm text-center text-muted-foreground">
          Lugares disponibles: {optimisticState.spots}
        </p>
      </div>
    );
  }

  // Si no hay plazas
  if (!canRegister) {
    return (
      <div className="space-y-2 w-full">
        <Button variant="secondary" disabled className="w-full">
          {optimisticState.spots === 0 ? 'Evento Agotado' : 'No disponible'}
        </Button>
        <p className="text-sm text-center text-muted-foreground">
          Lugares disponibles: 0
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 w-full">
      <Button
        onClick={handleRegister}
        disabled={isPending}
        className={cn('w-full gap-2', isPending && 'opacity-90 cursor-not-allowed')}
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? 'Procesando registro...' : 'Registrarse al evento'}
      </Button>
      <p className="text-sm text-center text-muted-foreground">
        Lugares disponibles: {optimisticState.spots}
      </p>
    </div>
  );
}
