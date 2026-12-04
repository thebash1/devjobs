/**
 * @fileoverview Estrategia de Web Scraping para Google Careers / Google Jobs.
 */

import * as cheerio from 'cheerio';
import { SCRAPER_SOURCES } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class GoogleJobsScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.GOOGLE, httpClient);
  }

  buildTargetUrl(params = {}) {
    const keyword = this.buildSearchKeyword(params.category, params.search || '');
    const url = new URL('https://www.google.com/about/careers/applications/jobs/results/');
    url.searchParams.set('q', keyword);
    url.searchParams.set('location', 'Latin America');
    return url.toString();
  }

  async parseResponse(htmlString, params = {}) {
    const $ = cheerio.load(htmlString);
    const jobs = [];

    $('li.lLd3Je').each((idx, el) => {
      if (jobs.length >= 10) return;

      const item = $(el);
      const title = item.find('h3.QJPWVe').first().text().trim();
      const rawLoc = item.find('.r0wTof').first().text().trim();
      const href = item.find('a.WpHeLc').attr('href') || '';
      const url = href.startsWith('http')
        ? href
        : `https://www.google.com/about/careers/applications/${href}`;

      if (!title) return;

      const job = new JobBuilder()
        .setId(`google-live-${idx}-${Date.now()}`)
        .setBasicInfo({
          title,
          company: 'Google Cloud / Alphabet',
          location: rawLoc || 'São Paulo / Ciudad de México / Bogotá (Híbrido)',
          country: 'LATAM',
          url,
          postedAt: 'Activo en Google Careers',
        })
        .setSource(this.sourceConfig, true)
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setRawDescription(`${title} Google Careers ${rawLoc}`)
        .build();

      jobs.push(job);
    });

    return jobs;
  }
}
