export type ValidationResult = string | null;

export type ValidatorFn = (value: string) => ValidationResult;

export const validators = {
  required: (label = 'This field'): ValidatorFn => (value: string) =>
    value.trim().length > 0 ? null : `${label} is required.`,

  email: (value: string): ValidationResult =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Please enter a valid email address.',

  minLength: (min: number, label = 'Value'): ValidatorFn => (value: string) =>
    value.trim().length >= min ? null : `${label} must be at least ${min} characters.`,

  positiveNumber: (label = 'Amount'): ValidatorFn => (value: string) => {
    const num = Number(value);
    return !Number.isNaN(num) && num > 0 ? null : `${label} must be greater than 0.`;
  },

  phone: (value: string): ValidationResult => {
    if (!value.trim()) return null;
    return /^[+\d\s()-]{7,20}$/.test(value.trim()) ? null : 'Please enter a valid phone number.';
  },

  compose: (...fns: ValidatorFn[]): ValidatorFn => (value: string) => {
    for (const fn of fns) {
      const err = fn(value);
      if (err) return err;
    }
    return null;
  },
};
