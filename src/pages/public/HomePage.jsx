// Screen 1: Landing / Home Page (Connected to Real MongoDB Stats & Active Crops)
import { useState, useEffect } from 'react';
import { getPublicPlatformStats } from '../../services/api';
import HeroSection from '../../components/home/HeroSection';
import FeaturedCrops from '../../components/home/FeaturedCrops';
import HowItWorks from '../../components/home/HowItWorks';
import Testimonials from '../../components/home/Testimonials';

const HomePage = () => {
  const [stats, setStats] = useState(null);
  const [featuredCrops, setFeaturedCrops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicPlatformStats()
      .then((res) => {
        if (!active || !res.data?.success) return;
        setStats(res.data.stats || null);
        setFeaturedCrops(Array.isArray(res.data.featuredCrops) ? res.data.featuredCrops : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      {/* Screen 1.1 — Hero: Heading, Search, Real MongoDB Stats */}
      <HeroSection stats={stats} loading={loading} />

      {/* Screen 1.2 — Featured Crops Grid (Live MongoDB Active Crops) */}
      <FeaturedCrops
        crops={featuredCrops}
        totalActiveCount={stats?.activeCropsCount ?? featuredCrops.length}
        loading={loading}
      />

      {/* Screen 1.3 — How It Works (4 steps) */}
      <HowItWorks />

      {/* Screen 1.4 — Farmer Testimonials */}
      <Testimonials />
    </main>
  );
};

export default HomePage;
