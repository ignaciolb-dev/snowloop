// Catálogo de errores del documento funcional (capítulo 9.2).
export const ERRORS = {
  'E-04': 'Debes aceptar este punto para continuar',
  'E-08': 'Revisa los campos marcados',
  'E-10': 'Verifica tu cuenta de cobro para aceptar solicitudes',
  'E-11': 'Elige fechas válidas, con un máximo de 60 días de antelación',
  'E-13': 'Esas fechas ya no están disponibles',
  'E-14': 'Este anuncio ya no está activo',
  'E-15': 'Añade al menos 3 fotos',
  'E-17': 'La fianza supera el máximo permitido',
  'E-18': 'Ese precio nuevo requiere factura',
  'E-22': 'El plazo ha vencido',
  'E-24': 'No pudimos confirmar el pago. No repitas la operación mientras lo comprobamos',
  'E-25': 'Esta acción no está permitida en el estado actual',
  'E-26': 'No se pudo retener la fianza. Cambia de tarjeta antes de la entrega',
  'E-29': 'La fianza no está confirmada. No entregues el material',
  'E-33': 'No tienes permiso para esta acción',
  'E-35': 'Debes ser mayor de 18 años para registrarte',
  'E-36': 'Reserva con al menos 24 horas de antelación',
} as const;
export type ErrorCode = keyof typeof ERRORS;
export class DomainError extends Error {
  constructor(public code: ErrorCode) { super(`${code}: ${ERRORS[code]}`); this.name = 'DomainError'; }
}
