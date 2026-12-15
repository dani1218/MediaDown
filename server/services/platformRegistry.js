import { youtubeService } from './youtubeService.js';
import { facebookService } from './facebookService.js';
import { instagramService } from './instagramService.js';
import { tiktokService } from './tiktokService.js';
import { twitterService } from './twitterService.js';
import { pinterestService } from './pinterestService.js';
import { redditService } from './redditService.js';
import { unsupportedPlatform } from '../utils/errors.js';

const services = [
  youtubeService,
  facebookService,
  instagramService,
  tiktokService,
  twitterService,
  pinterestService,
  redditService,
];

const byId = new Map(services.map((service) => [service.id, service]));

export function getPlatforms() {
  return services.map((service) => service.publicInfo());
}

export function getPlatformById(id) {
  return byId.get(String(id || '').toLowerCase()) || null;
}

export function detectPlatform(parsedUrl) {
  const service = services.find((candidate) => candidate.matches(parsedUrl));
  if (!service) {
    throw unsupportedPlatform(
      'That link is not supported. Try YouTube, Facebook, Instagram, TikTok, X, Pinterest, or Reddit.',
    );
  }
  service.validate(parsedUrl);
  return service;
}

export { services };
