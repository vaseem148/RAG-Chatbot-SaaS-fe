import type { Metadata } from 'next';
import { SignUp } from '@/components/auth';

export const metadata: Metadata = { title: 'Make a workspace' };

export default function Page() {
  return <SignUp />;
}
