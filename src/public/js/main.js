/**
 * @fileoverview Controlador principal del cliente (main.js).
 * Gestiona el estado reactivo de los filtros, búsqueda de bancos en Latinoamérica,
 * control de retraso anti-scraping (RateLimiter) y renderizado de vacantes.
 */

import { JobsApi } from './api/jobsApi.js';
import { renderJobCard } from './components/JobCard.js';
import { renderJobDetailModal } from './components/JobDetailModal.js';
import { updateScraperConsole } from './components/ScraperConsole.js';

const state = {
  filters: {
    category: '',
    modality: '',
    experienceLevel: '',
    source: '',
    bankQuery: '',
    search: '',
  },
  delayMs: 2200,
  jobsCache: [],
};

const elements = {
  jobsGrid: document.getElementById('jobsGrid'),
  statTotalJobs: document.getElementById('statTotalJobs'),
  statLatamBanks: document.getElementById('statLatamBanks'),
  statModalities: document.getElementById('statModalities'),
  statExperience: document.getElementById('statExperience'),
  searchInput: document.getElementById('searchInput'),
  bankCustomInput: document.getElementById('bankCustomInput'),
  scrapeBankBtn: document.getElementById('scrapeBankBtn'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  bankChipsContainer: document.getElementById('bankChipsContainer'),
  categoryFilterGroup: document.getElementById('categoryFilterGroup'),
  modalityFilterGroup: document.getElementById('modalityFilterGroup'),
  experienceFilterGroup: document.getElementById('experienceFilterGroup'),
  sourceFilterGroup: document.getElementById('sourceFilterGroup'),
  delaySlider: document.getElementById('delaySlider'),
  delayValueDisplay: document.getElementById('delayValueDisplay'),
  runLiveScrapeBtn: document.getElementById('runLiveScrapeBtn'),
  scraperStateBadge: document.getElementById('scraperStateBadge'),
  toggleConsoleBtn: document.getElementById('toggleConsoleBtn'),
  telemetryDrawer: document.getElementById('telemetryDrawer'),
  jobModalBackdrop: document.getElementById('jobModalBackdrop'),
  jobModalContent: document.getElementById('jobModalContent'),
};

function renderStats(stats) {
  if (!stats) return;
  elements.statTotalJobs.textContent = stats.total ?? 0;
  elements.statLatamBanks.textContent = stats.latamBanksCount ?? 0;
  const mod = stats.byModality || {};
  elements.statModalities.textContent = `${mod.remoto || 0} / ${mod.hibrido || 0} / ${mod.presencial || 0}`;
  const exp = stats.byExperience || {};
  elements.statExperience.textContent = `${exp.practicante || 0} / ${exp.junior || 0} / ${exp.senior || 0}`;
}

function renderJobsList(jobs = []) {
  state.jobsCache = jobs;

  if (jobs.length === 0) {
    elements.jobsGrid.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">0 VACANTES ENCONTRADAS EN CACHÉ CON ESTOS FILTROS</h3>
        <p class="mono-muted" style="margin-bottom: 16px;">
          Puedes pulsar "EJECUTAR WEB-SCRAPING EN VIVO" para buscar y extraer vacantes con estos parámetros en tiempo real, o limpiar los filtros.
        </p>
        <button type="button" class="btn-card btn-card--primary" id="emptyStateScrapeBtn">
          ⚡ EXTRAER CON WEB-SCRAPING AHORA
        </button>
      </div>
    `;
    const btn = document.getElementById('emptyStateScrapeBtn');
    if (btn) btn.addEventListener('click', () => runLiveScrape());
    return;
  }

  elements.jobsGrid.innerHTML = jobs.map((job) => renderJobCard(job)).join('');
}

async function refreshJobs() {
  try {
    const result = await JobsApi.fetchJobs(state.filters);
    renderJobsList(result.jobs);
    renderStats(result.stats);
    updateScraperConsole(result.scraperStatus);
  } catch (error) {
    console.error('Error al cargar empleos:', error);
  }
}

async function runLiveScrape() {
  try {
    elements.runLiveScrapeBtn.disabled = true;
    elements.runLiveScrapeBtn.innerHTML = `<span class="btn-icon">⏳</span> SCRAPEANDO CON RETRASO (${state.delayMs}ms)...`;
    elements.scraperStateBadge.textContent = 'THROTTLING ACTIVO';
    elements.telemetryDrawer.classList.remove('hidden');

    const result = await JobsApi.triggerLiveScrape({
      ...state.filters,
      delayMs: state.delayMs,
    });

    renderJobsList(result.jobs);
    renderStats(result.stats);
    updateScraperConsole(result.scraperStatus);
    elements.scraperStateBadge.textContent = `+${result.insertedCount} EXTRAÍDAS`;
  } catch (error) {
    elements.scraperStateBadge.textContent = 'MODO RESILIENTE';
    console.error('Error en live scrape:', error);
  } finally {
    elements.runLiveScrapeBtn.disabled = false;
    elements.runLiveScrapeBtn.innerHTML = `<span class="btn-icon">⚡</span> EJECUTAR WEB-SCRAPING EN VIVO`;
  }
}

function bindSegmentedGroup(container, filterKey) {
  if (!container) return;
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;

    container.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.filters[filterKey] = btn.dataset.value || '';
    refreshJobs();
  });
}

function initEventListeners() {
  bindSegmentedGroup(elements.categoryFilterGroup, 'category');
  bindSegmentedGroup(elements.modalityFilterGroup, 'modality');
  bindSegmentedGroup(elements.experienceFilterGroup, 'experienceLevel');
  bindSegmentedGroup(elements.sourceFilterGroup, 'source');

  // Chips de Bancos más buscados en América Latina
  elements.bankChipsContainer.addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;

    elements.bankChipsContainer
      .querySelectorAll('.filter-chip')
      .forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');

    const bankId = chip.dataset.bank || '';
    state.filters.bankQuery = bankId;
    elements.bankCustomInput.value = bankId;
    refreshJobs();
  });

  // Búsqueda por texto libre con debounce ligero
  let searchTimer = null;
  elements.searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.filters.search = e.target.value;
      refreshJobs();
    }, 220);
  });

  // Input manual de Banco en Latinoamérica
  let bankTimer = null;
  elements.bankCustomInput.addEventListener('input', (e) => {
    clearTimeout(bankTimer);
    const val = e.target.value.trim();
    elements.bankChipsContainer
      .querySelectorAll('.filter-chip')
      .forEach((c) => c.classList.toggle('active', c.dataset.bank === val.toLowerCase()));

    bankTimer = setTimeout(() => {
      state.filters.bankQuery = val;
      refreshJobs();
    }, 250);
  });

  // Botón buscar/scrapear banco ingresado
  elements.scrapeBankBtn.addEventListener('click', async () => {
    const customBank = elements.bankCustomInput.value.trim();
    state.filters.bankQuery = customBank;
    await refreshJobs();
    if (state.jobsCache.length === 0 && customBank) {
      await runLiveScrape();
    }
  });

  // Reset de filtros
  elements.clearFiltersBtn.addEventListener('click', () => {
    state.filters = {
      category: '',
      modality: '',
      experienceLevel: '',
      source: '',
      bankQuery: '',
      search: '',
    };
    elements.searchInput.value = '';
    elements.bankCustomInput.value = '';

    document.querySelectorAll('.segmented-group').forEach((group) => {
      group.querySelectorAll('.seg-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === 0);
      });
    });

    elements.bankChipsContainer.querySelectorAll('.filter-chip').forEach((chip, idx) => {
      chip.classList.toggle('active', idx === 0);
    });

    refreshJobs();
  });

  // Slider de retraso anti-scraping (delayMs)
  elements.delaySlider.addEventListener('input', (e) => {
    state.delayMs = Number(e.target.value);
    elements.delayValueDisplay.textContent = `${state.delayMs} ms (+ ~850ms jitter)`;
  });

  // Botón de Web-Scraping en Vivo
  elements.runLiveScrapeBtn.addEventListener('click', () => runLiveScrape());

  // Mostrar/Ocultar Consola de Telemetría
  elements.toggleConsoleBtn.addEventListener('click', () => {
    elements.telemetryDrawer.classList.toggle('hidden');
  });

  // Abrir Modal de Ficha Completa
  elements.jobsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-open-modal');
    if (!btn) return;
    const jobId = btn.dataset.jobId;
    const job = state.jobsCache.find((j) => j.id === jobId);
    if (!job) return;

    elements.jobModalContent.innerHTML = renderJobDetailModal(job);
    elements.jobModalBackdrop.classList.remove('hidden');

    const closeBtn = document.getElementById('closeModalBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        elements.jobModalBackdrop.classList.add('hidden');
      });
    }
  });

  elements.jobModalBackdrop.addEventListener('click', (e) => {
    if (e.target === elements.jobModalBackdrop) {
      elements.jobModalBackdrop.classList.add('hidden');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  refreshJobs();
});
