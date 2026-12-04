/**
 * @fileoverview Estrategia de Web Scraping para InfoJobs.
 */

import * as cheerio from 'cheerio';
import { SCRAPER_SOURCES } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class InfoJobsScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.INFOJOBS, httpClient);
  }

  buildTargetUrl(params = {}) {
    const keyword = this.buildSearchKeyword(params.category, params.search || '');
    const url = new URL('https://www.infojobs.net/jobsearch/search-results/list.xhtml');
    url.searchParams.set('keyword', keyword);
    return url.toString();
  }

  async parseResponse(htmlString, params = {}) {
    const $ = cheerio.load(htmlString);
    const jobs = [];

    $('li.ij-OfferCardContent, div.sui-AtomCard, article').each((idx, el) => {
      if (jobs.length >= 8) return;

      const card = $(el);
      const title = card.find('h2 a, a.ij-OfferCardContent-description-title-link').first().text().trim();
      const company = card
        .find('h3 a, a.ij-OfferCardContent-description-subtitle-link')
        .first()
        .text()
        .trim();
      const location = card
        .find('span.ij-OfferCardContent-description-list-item-truncate')
        .first()
        .text()
        .trim();
      const href = card.find('h2 a').first().attr('href') || 'https://www.infojobs.net';

      if (!title) return;

      const job = new JobBuilder()
        .setId(`infojobs-live-${idx}-${Date.now()}`)
        .setBasicInfo({
          title,
          company: company || 'Consultora IT Global',
          location: location || 'Híbrido / Remoto (Hispanoamérica & España)',
          country: 'Hispanoamérica / ES',
          url: href.startsWith('//') ? `https:${href}` : href,
          postedAt: 'Publicado hoy',
        })
        .setSource(this.sourceConfig, true)
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setRawDescription(`${title} ${company} ${location}`)
        .build();

      jobs.push(job);
    });

    return jobs;
  }
}
