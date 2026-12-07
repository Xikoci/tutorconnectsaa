import { VerificationStatus } from '../types.ts';

export interface SaceVerificationResult {
  success: boolean;
  message: string;
  status: VerificationStatus;
}

export const verifySaceRegistry = async (
  saceNumber: string,
  idNumber: string
): Promise<SaceVerificationResult> => {
  const cleanSace = saceNumber.trim().toUpperCase();
  const cleanId = idNumber.trim().replace(/\s+/g, '');

  await new Promise((resolve) => setTimeout(resolve, 900));

  if (!/^SACE\d{4,}$/.test(cleanSace)) {
    return {
      success: false,
      message: 'Enter a valid SACE number starting with "SACE" followed by at least 4 digits (e.g. SACE102938).',
      status: VerificationStatus.NOT_STARTED,
    };
  }

  if (!/^\d{13}$/.test(cleanId)) {
    return {
      success: false,
      message: 'Please enter a valid 13-digit South African ID number.',
      status: VerificationStatus.NOT_STARTED,
    };
  }

  return {
    success: true,
    message: 'SACE credentials and SA ID submitted for admin verification.',
    status: VerificationStatus.PENDING,
  };
};
