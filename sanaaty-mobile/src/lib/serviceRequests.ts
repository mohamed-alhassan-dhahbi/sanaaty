import type { ServiceRequestStatus, UserRole } from '@/lib/types';

export type ServiceRequestAction = 'cancel' | 'accept' | 'refuse' | 'close';

export interface ServiceRequestActionOption {
  action: ServiceRequestAction;
  label: string;
  confirm: boolean;
  confirmMessage?: string;
  danger?: boolean;
}

const CUSTOMER_CANCELLABLE: ServiceRequestStatus[] = ['NEW', 'CONSULTED', 'ACCEPTED'];

const CANCEL_OPTION: ServiceRequestActionOption = {
  action: 'cancel',
  label: 'Annuler',
  confirm: true,
  confirmMessage: 'Annuler cette demande de service ?',
  danger: true,
};

export function actionsFor(
  role: UserRole,
  status: ServiceRequestStatus,
): ServiceRequestActionOption[] {
  if (role === 'CUSTOMER') {
    return CUSTOMER_CANCELLABLE.includes(status)
      ? [
          {
            action: 'cancel',
            label: 'Annuler la demande',
            confirm: true,
            confirmMessage: 'Annuler cette demande de service ?',
            danger: true,
          },
        ]
      : [];
  }

  if (role === 'ARTISAN') {
    switch (status) {
      case 'NEW':
        return [CANCEL_OPTION];
      case 'CONSULTED':
        return [
          { action: 'accept', label: 'Accepter', confirm: false },
          {
            action: 'refuse',
            label: 'Refuser',
            confirm: true,
            confirmMessage: 'Refuser cette demande de service ?',
            danger: true,
          },
          CANCEL_OPTION,
        ];
      case 'ACCEPTED':
        return [
          {
            action: 'close',
            label: 'Clôturer',
            confirm: true,
            confirmMessage: 'Clôturer cette demande acceptée ?',
          },
          CANCEL_OPTION,
        ];
      default:
        return [];
    }
  }

  return [];
}

export function serviceRequestActionPath(
  role: UserRole,
  requestId: string,
  action: ServiceRequestAction,
): string {
  if (role === 'CUSTOMER') {
    if (action !== 'cancel') {
      throw new Error('Action non autorisée pour un client.');
    }
    return `/api/service-requests/${requestId}/cancel`;
  }
  if (role === 'ARTISAN') {
    return `/api/artisans/me/service-requests/${requestId}/${action}`;
  }
  throw new Error('Action non autorisée.');
}
