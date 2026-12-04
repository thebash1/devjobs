/**
 * @fileoverview Estrategia de Web Scraping especializada en Bancos de Latinoamérica
 * ("más buscados en América Latina o banco ingresado por el usuario").
 * Utiliza búsqueda focalizada en portales abiertos para extraer vacantes TI y Ciberseguridad
 * de entidades bancarias como Nubank, Bancolombia, BBVA, Santander, Itaú, BCP, Banco de Bogotá,
 * Scotiabank, Davivienda o cualquier banco ingresado manualmente.
 */

import * as cheerio from 'cheerio';
import { SCRAPER_SOURCES, TOP_LATAM_BANKS } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class LatamBanksScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.LATAM_BANKS, httpClient);
  }

  buildTargetUrl(params = {}) {
    const requestedBank = (params.bankQuery || '').trim();
    const matchedBank = TOP_LATAM_BANKS.find(
      (b) =>
        b.id === requestedBank.toLowerCase() ||
        b.name.toLowerCase().includes(requestedBank.toLowerCase())
    );

    const bankTerm = matchedBank
      ? matchedBank.name.split(' ')[0]
      : requestedBank || 'Nubank OR Bancolombia OR BBVA OR Santander OR BCP';

    const roleTerm = this.buildSearchKeyword(params.category, params.search || '');
    const url = new URL('https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search');
    url.searchParams.set('keywords', `${bankTerm} ${roleTerm}`);
    url.searchParams.set('location', 'Latin America');
    url.searchParams.set('start', '0');
    return url.toString();
  }

  async parseResponse(htmlString, params = {}) {
    const $ = cheerio.load(htmlString);
    const jobs = [];
    const customBankLabel = (params.bankQuery || '').trim();

    $('div.base-card, li').each((idx, el) => {
      if (jobs.length >= 10) return;

      const card = $(el);
      const title = card.find('h3.base-search-card__title').text().trim();
      const company = card.find('h4.base-search-card__subtitle').text().trim();
      const location = card.find('span.job-search-card__location').text().trim();
      const url = card.find('a.base-card__full-link').attr('href') || 'https://www.linkedin.com/jobs';
      const postedAt =
        card.find('time.job-search-card__listdate, time').first().text().trim() || 'Hace 1 día';

      if (!title || !company) return;

      const matchedBank = TOP_LATAM_BANKS.find((b) =>
        b.searchKeywords.some((kw) => company.toLowerCase().includes(kw))
      );

      const job = new JobBuilder()
        .setId(`bank-latam-live-${idx}-${Date.now()}`)
        .setBasicInfo({
          title,
          company: matchedBank ? matchedBank.name : company,
          location: location || 'Latinoamérica (Banca Digital)',
          country: location.split(',').pop()?.trim() || 'LATAM',
          url: url.split('?')[0],
          postedAt,
        })
        .setSource(this.sourceConfig, true)
        .setBankMetadata({
          isLatamBank: true,
          bankId: matchedBank?.id || (customBankLabel ? customBankLabel.toLowerCase() : 'custom-bank'),
        })
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setRawDescription(`${title} en ${company} (${location}) Banca Latinoamericana`)
        .build();

      jobs.push(job);
    });

    return jobs;
  }
}
