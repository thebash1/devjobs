/**
 * @fileoverview Estrategia de Web Scraping para Computrabajo LATAM (Colombia / México / Perú / Chile).
 */

import * as cheerio from 'cheerio';
import { JOB_CATEGORIES, SCRAPER_SOURCES } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class ComputrabajoScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.COMPUTRABAJO, httpClient);
  }

  buildTargetUrl(params = {}) {
    const slugMap = {
      [JOB_CATEGORIES.BACKEND]: 'trabajo-de-desarrollador-backend',
      [JOB_CATEGORIES.FRONTEND]: 'trabajo-de-desarrollador-frontend',
      [JOB_CATEGORIES.FULLSTACK]: 'trabajo-de-desarrollador-fullstack',
      [JOB_CATEGORIES.CYBERSECURITY]: 'trabajo-de-ciberseguridad',
    };
    const slug = slugMap[params.category] || 'trabajo-de-desarrollador-software';
    return `https://co.computrabajo.com/${slug}`;
  }

  async parseResponse(htmlString, params = {}) {
    const $ = cheerio.load(htmlString);
    const jobs = [];

    $('article.box_offer').each((idx, el) => {
      if (jobs.length >= 10) return;

      const article = $(el);
      const titleAnchor = article.find('h2 a, a.js-o-link').first();
      const title = titleAnchor.text().trim();
      const relativeHref = titleAnchor.attr('href') || '';
      const url = relativeHref.startsWith('http')
        ? relativeHref
        : `https://co.computrabajo.com${relativeHref}`;

      const infoLines = article
        .find('p.fs16')
        .text()
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const company = infoLines[0] || 'Empresa Tecnológica LATAM';
      const location = infoLines[1] || 'Bogotá / Remoto, Colombia';
      const salaryBadge = article.find('.mis-1, span.dIB').text().trim();

      if (!title) return;

      const job = new JobBuilder()
        .setId(`computrabajo-live-${idx}-${Date.now()}`)
        .setBasicInfo({
          title,
          company,
          location: `${location}, Colombia`,
          country: 'Colombia',
          url,
          postedAt: 'Reciente en Computrabajo',
        })
        .setSource(this.sourceConfig, true)
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setSpecifications({
          salario: /\d/.test(salaryBadge) ? salaryBadge : undefined,
        })
        .setRawDescription(`${title} ${company} ${location} ${salaryBadge}`)
        .build();

      jobs.push(job);
    });

    return jobs;
  }
}
