import { HeroBanner } from '@/components/home';
import { FeaturedPackages } from '@/components/packages';

export default function HomePage() {
  return (
    <main>
      <HeroBanner />
      <FeaturedPackages />
    </main>
  );
}
