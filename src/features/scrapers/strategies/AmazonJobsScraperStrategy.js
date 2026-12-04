/**
 * @fileoverview Estrategia de Web Scraping para Amazon Jobs (API Pública JSON de Vacantes).
 */

import { SCRAPER_SOURCES } from '../../../config/constants.js';
import { JobBuilder } from '../../jobs/models/JobBuilder.js';
import { BaseScraperStrategy } from './BaseScraperStrategy.js';

export class AmazonJobsScraperStrategy extends BaseScraperStrategy {
  constructor(httpClient) {
    super(SCRAPER_SOURCES.AMAZON, httpClient);
  }

  getResponseType() {
    return 'json';
  }

  buildTargetUrl(params = {}) {
    const keyword = this.buildSearchKeyword(params.category, params.search || '');
    const url = new URL('https://www.amazon.jobs/en/search.json');
    url.searchParams.set('base_query', keyword);
    url.searchParams.set('result_limit', '10');
    url.searchParams.set('offset', '0');
    return url.toString();
  }

  async parseResponse(jsonData, params = {}) {
    const rawJobs = Array.isArray(jsonData?.jobs) ? jsonData.jobs : [];
    const jobs = [];

    for (const item of rawJobs.slice(0, 10)) {
      const qualifications = (item.basic_qualifications || '')
        .replace(/<[^>]+>/g, ' ')
        .split(/[•·\n]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 12)
        .slice(0, 5);

      const job = new JobBuilder()
        .setId(`amazon-live-${item.id_icims || item.id || Date.now()}`)
        .setBasicInfo({
          title: item.title || 'Software Development Engineer',
          company: item.company_name || 'Amazon Web Services (AWS)',
          location: item.normalized_location || item.location || 'América Latina / Global',
          country: item.country_code || 'LATAM / Global',
          url: item.job_path
            ? `https://www.amazon.jobs${item.job_path}`
            : 'https://www.amazon.jobs',
          postedAt: item.posted_date || 'Reciente',
        })
        .setSource(this.sourceConfig, true)
        .setClassification({
          category: params.category || undefined,
          modality: params.modality || undefined,
          experienceLevel: params.experienceLevel || undefined,
        })
        .setSpecifications({
          requisitos: qualifications.length >= 2 ? qualifications : undefined,
        })
        .setRawDescription(
          `${item.title || ''} ${item.description_short || ''} ${item.basic_qualifications || ''}`
        )
        .build();

      jobs.push(job);
    }

    return jobs;
  }
}
