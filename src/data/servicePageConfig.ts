import { services } from './services';

const laundryService = services.find((service) => service.slug === 'laundry-drains');
if (laundryService) {
  laundryService.title = 'Washing Machine / Laundry Drain Cleaning';
}

export const servicePageTitles: Record<string, string> = {
  'emergency-drain-cleaning': 'Emergency Drain Cleaning | A-1 Drain Cleaning',
  'main-drain-cleaning': 'Main Drain Cleaning | A-1 Drain Cleaning',
  'sewer-line-cleaning': 'Sewer Line Cleaning | A-1 Drain Cleaning',
  'tree-roots-in-sewer-line': 'Tree Roots in Sewer Lines | A-1 Drain Cleaning',
  'hydro-jetting': 'Hydro Jetting | A-1 Drain Cleaning',
  'basement-floor-drains': 'Floor Drain Cleaning | Basement Floor Drain Backups | A-1 Drain Cleaning',
  'kitchen-drains': 'Kitchen Drain Cleaning | A-1 Drain Cleaning',
  'bathroom-drain-cleaning': 'Bathroom Drain Cleaning | A-1 Drain Cleaning',
  'laundry-drains': 'Washing Machine / Laundry Drain Cleaning | A-1 Drain Cleaning',
  'sewer-backup-emergency': 'Sewer Backup Emergency Service | A-1 Drain Cleaning',
  'smoke-testing': 'Smoke Testing | A-1 Drain Cleaning',
  'roof-drains': 'Roof Drain Cleaning | A-1 Drain Cleaning',
  'sewer-camera-inspection': 'Sewer Camera Inspection | A-1 Drain Cleaning',
};

export const servicePageDescriptions: Record<string, string> = {
  'emergency-drain-cleaning': 'Emergency drain cleaning for stopped or clogged household drains in Mason City and nearby communities. A-1 Drain Cleaning provides 24/7 service.',
  'main-drain-cleaning': 'Main drain cleaning when a blockage in the shared building drain affects multiple fixtures in Mason City and nearby communities.',
  'sewer-line-cleaning': 'Private sewer line cleaning for blockages in the underground line carrying wastewater away from the house in Mason City and nearby communities.',
  'tree-roots-in-sewer-line': 'Tree roots in sewer lines can restrict flow and cause recurring blockages. A-1 Drain Cleaning removes root obstructions in Mason City and nearby communities.',
  'hydro-jetting': 'Hydro jetting uses pressurized water to clean suitable drain and sewer lines when buildup cannot be cleared effectively by other methods.',
  'basement-floor-drains': 'Floor drain cleaning in Mason City, Iowa. Help with clogged floor drains, basement floor drain backups, and wastewater coming up through the drain.',
  'kitchen-drains': 'Kitchen sink drain cleaning for slow or stopped drains in Mason City and nearby communities.',
  'bathroom-drain-cleaning': 'Bathroom sink, shower, and bathtub drain cleaning in Mason City and nearby communities.',
  'laundry-drains': 'Washing machine and laundry drain cleaning for overflowing standpipes and laundry drains in Mason City and nearby communities.',
  'sewer-backup-emergency': 'Sewage coming up through a floor drain, tub, or toilet? A-1 Drain Cleaning provides 24/7 sewer backup service.',
  'smoke-testing': 'Smoke testing can help locate openings or disconnected piping in a drain or sewer system. Serving Mason City and nearby communities.',
  'roof-drains': 'Roof drain cleaning for blocked roof drains and connected piping in Mason City and nearby communities.',
  'sewer-camera-inspection': 'Sewer camera inspections to investigate recurring blockages and check accessible sewer pipe conditions in Mason City and nearby communities.',
};

export const relatedServiceSlugs: Record<string, string[]> = {
  'emergency-drain-cleaning': ['main-drain-cleaning', 'sewer-backup-emergency'],
  'main-drain-cleaning': ['sewer-line-cleaning', 'basement-floor-drains', 'sewer-backup-emergency'],
  'sewer-line-cleaning': ['main-drain-cleaning', 'tree-roots-in-sewer-line', 'hydro-jetting'],
  'tree-roots-in-sewer-line': ['sewer-line-cleaning', 'main-drain-cleaning'],
  'hydro-jetting': ['main-drain-cleaning', 'sewer-line-cleaning'],
  'basement-floor-drains': ['main-drain-cleaning', 'sewer-line-cleaning', 'laundry-drains', 'sewer-backup-emergency'],
  'kitchen-drains': ['bathroom-drain-cleaning', 'main-drain-cleaning'],
  'bathroom-drain-cleaning': ['kitchen-drains', 'main-drain-cleaning'],
  'laundry-drains': ['basement-floor-drains', 'main-drain-cleaning'],
  'sewer-backup-emergency': ['main-drain-cleaning', 'sewer-line-cleaning', 'basement-floor-drains'],
  'smoke-testing': ['main-drain-cleaning', 'sewer-line-cleaning'],
  'roof-drains': ['main-drain-cleaning', 'sewer-line-cleaning'],
  'sewer-camera-inspection': ['sewer-line-cleaning', 'tree-roots-in-sewer-line'],
};

export const featuredServiceCitySlugs = [
  'mason-city', 'clear-lake', 'charles-city', 'forest-city', 'garner',
  'northwood', 'nora-springs', 'rockwell', 'hampton',
];
