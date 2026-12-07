/**
 * South African Payment Integration Service (PayFast & Ozow)
 */

export interface CheckoutReceipt {
  reference: string;
  gateway: 'payfast' | 'ozow' | 'card';
  amountZar: number;
  escrowStatus: 'HELD_IN_ESCROW';
  processedAt: string;
}

export const processEscrowCheckout = async (params: {
  bookingId: string;
  teacherName: string;
  subject: string;
  amountZar: number;
  method: 'payfast' | 'ozow' | 'card';
}): Promise<CheckoutReceipt> => {
  await new Promise((resolve) => setTimeout(resolve, 1100));

  const prefix = params.method === 'payfast' ? 'PF' : params.method === 'ozow' ? 'OZ' : 'CRD';
  const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  return {
    reference: `${prefix}-${randomCode}`,
    gateway: params.method,
    amountZar: params.amountZar,
    escrowStatus: 'HELD_IN_ESCROW',
    processedAt: new Date().toISOString(),
  };
};
