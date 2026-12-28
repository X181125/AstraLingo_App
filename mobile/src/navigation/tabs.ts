import type { IconName } from '@/ui/DiscoveryUI';

export const tabs = [
  { name: 'home', title: 'Home', selected: 'home', icon: 'home-outline' },
  { name: 'study', title: 'Study', selected: 'book', icon: 'book-outline' },
  { name: 'dictionary', title: 'Dictionary', selected: 'search', icon: 'search-outline' },
  { name: 'profile', title: 'Profile', selected: 'person', icon: 'person-outline' },
] as const satisfies readonly { name: string; title: string; selected: IconName; icon: IconName }[];
