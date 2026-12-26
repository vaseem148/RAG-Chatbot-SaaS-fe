import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Later classes win over earlier ones, so a caller can change one thing of a component. */
export const cn = (...classes: ClassValue[]) => twMerge(clsx(classes));
