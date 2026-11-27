export function checkAndNotifyMapsQuotaError(error: unknown): boolean {
  if (!error) return false;
  const errObj = error as {
    status?: string | number;
    code?: string | number;
    message?: string;
    error?: {status?: string};
  };

  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : String(errObj?.message ?? '');

  const status = errObj?.status ?? errObj?.code ?? errObj?.error?.status;

  const isQuotaError =
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'OVER_QUERY_LIMIT' ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('OVER_QUERY_LIMIT') ||
    message.includes('OverQuotaMapError') ||
    message.includes('QuotaExceededError') ||
    message.includes('429');

  if (isQuotaError) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}
