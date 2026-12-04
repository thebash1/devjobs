/**
 * @fileoverview Estrategia de Web Scraping para LinkedIn Jobs (Guest Search Endpoint).
 */

import * as cheerio from 'cheerio';
import { SCRAPER_SOURCES } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class LinkedInScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.LINKEDIN, httpClient);
  }

  buildTargetUrl(params = {}) {
    const keyword = this.buildSearchKeyword(params.category, params.bankQuery || params.search || '');
    const location = params.location || 'Latin America';
    const url = new URL('https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search');
    url.searchParams.set('keywords', keyword);
    url.searchParams.set('location', location);
    url.searchParams.set('start', '0');
    return url.toString();
  }

  async parseResponse(htmlString, params = {}) {
    const $ = cheerio.load(htmlString);
    const jobs = [];

    $('div.base-card, li').each((idx, el) => {
      if (jobs.length >= 10) return;

      const card = $(el);
      const title = card.find('h3.base-search-card__title').text().trim();
      const company = card.find('h4.base-search-card__subtitle').text().trim();
      const location = card.find('span.job-search-card__location').text().trim();
      const url = card.find('a.base-card__full-link').attr('href') || 'https://www.linkedin.com/jobs';
      const postedAt =
        card.find('time.job-search-card__listdate, time').first().text().trim() || 'Hace 2 días';

      if (!title || !company) return;

      const job = new JobBuilder()
        .setId(`linkedin-live-${idx}-${Date.now()}`)
        .setBasicInfo({
          title,
          company,
          location: location || 'Latinoamérica (Remoto / Híbrido)',
          country: location.split(',').pop()?.trim() || 'LATAM',
          url: url.split('?')[0],
          postedAt,
        })
        .setSource(this.sourceConfig, true)
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setRawDescription(`${title} en ${company} (${location})`)
        .build();

      jobs.push(job);
    });

    return jobs;
  }
}
