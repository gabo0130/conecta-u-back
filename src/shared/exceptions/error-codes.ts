/**
 * Códigos estables que acompañan a algunos errores (`{ statusCode, message, code }`), para que el
 * front distinga casos con el mismo estado HTTP sin comparar el texto del mensaje, que puede
 * cambiar de redacción.
 */
export const ERROR_CODES = {
  /** 409: ya hay un análisis PENDIENTE para el proyecto. */
  ANALYSIS_IN_PROGRESS: 'ANALYSIS_IN_PROGRESS',
  /** 409: se llegó al máximo de análisis por día del proyecto. */
  ANALYSIS_DAILY_LIMIT: 'ANALYSIS_DAILY_LIMIT',
  /** 409: proyecto, catálogo y prompt iguales al último análisis; se puede reenviar con `force`. */
  ANALYSIS_UNCHANGED: 'ANALYSIS_UNCHANGED',
  /** 503: la cuota diaria de la IA está agotada en todos los modelos; no se creó el intento. */
  AI_QUOTA_EXHAUSTED: 'AI_QUOTA_EXHAUSTED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
