import { services } from './services';

// Only services actually offered by A-1 are included in the business catalog.
export const schemaServices = services;

const slugs = schemaServices.map((service) => service.slug);
if (new Set(slugs).size !== slugs.length) {
  throw new Error('Schema service inventory contains duplicate service slugs.');
}
const titles = schemaServices.map((service) => service.title);
if (new Set(titles).size !== titles.length) {
  throw new Error('Schema service inventory contains duplicate service names.');
}
