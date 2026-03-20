const rawDocuments = [
  {
    id: 'text-1',
    title: 'Anleitung 1: Drucker konfigurieren',
    raw: `Der Benutzer meldet sich am System an und informiert den Administrator, falls ein Fehler erscheint. Anschließend prüft der Mitarbeiter im Service, ob der Kunde das richtige Druckerprofil gewählt hat. Wenn der Techniker die Freigabe erteilt, speichert der Benutzer die Einstellungen.`
  },
  {
    id: 'text-2',
    title: 'Anleitung 2: Wartungsprotokoll ausfüllen',
    raw: `Jeder Monteur trägt seinen Namen in das Formular ein. Danach bestätigt der Bearbeiter, dass der Lieferant den Zugang freigegeben hat. Der Leser der Dokumentation kontrolliert abschließend, ob der Mitarbeiter alle Prüfschritte dokumentiert hat.`
  },
  {
    id: 'text-3',
    title: 'Anleitung 3: Kundendaten exportieren',
    raw: `Der Redakteur übernimmt den Text aus dem CMS. Danach exportiert der Sachbearbeiter die Datei für den Kunden und informiert den Benutzer über den Abschluss. Zur Sicherheit meldet der Autor jeden ungewöhnlichen Eintrag an den Administrator.`
  }
];

const replacementRules = [
  [/\bBenutzer\b/g, 'Benutzer:innen'],
  [/\bBenutzers\b/g, 'Benutzer:innen'],
  [/\bBenutzern\b/g, 'Benutzer:innen'],
  [/\bAdministrator\b/g, 'Administrator:innen'],
  [/\bAdministratoren\b/g, 'Administrator:innen'],
  [/\bMitarbeiter\b/g, 'Mitarbeitende'],
  [/\bKunde\b/g, 'Kund:innen'],
  [/\bKunden\b/g, 'Kund:innen'],
  [/\bTechniker\b/g, 'Techniker:innen'],
  [/\bMonteur\b/g, 'Monteur:innen'],
  [/\bBearbeiter\b/g, 'Bearbeitende'],
  [/\bLieferant\b/g, 'Lieferpartner'],
  [/\bLeser\b/g, 'Lesende'],
  [/\bRedakteur\b/g, 'Redakteur:innen'],
  [/\bSachbearbeiter\b/g, 'Sachbearbeitende'],
  [/\bAutor\b/g, 'Autor:innen']
];

const securityPatterns = [
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  /<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi,
  /on\w+\s*=\s*(["']).*?\1/gi,
  /javascript:/gi,
  /<[^>]+>/g
];

let state = {
  gendered: false,
  direction: 'ltr',
  removedTokens: 0
};

function sanitizeAuthorText(input) {
  let cleaned = input;
  let removed = 0;

  securityPatterns.forEach((pattern) => {
    const matches = cleaned.match(pattern);
    if (matches) {
      removed += matches.length;
    }
    cleaned = cleaned.replace(pattern, '');
  });

  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
  return { cleaned, removed };
}

function applyGenderRules(input) {
  return replacementRules.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), input);
}

function documentPipeline(rawText) {
  const { cleaned, removed } = sanitizeAuthorText(rawText);
  const text = state.gendered ? applyGenderRules(cleaned) : cleaned;
  return { text, removed };
}

function renderDocuments() {
  const container = document.getElementById('document-list');
  container.innerHTML = '';
  let removedSum = 0;

  rawDocuments.forEach((doc) => {
    const processed = documentPipeline(doc.raw);
    removedSum += processed.removed;

    const article = document.createElement('article');
    article.className = 'text-card p-4 p-lg-4 mb-4';
    article.id = doc.id;

    const headline = document.createElement('div');
    headline.className = 'd-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-3';
    headline.innerHTML = `
      <div>
        <h2 class="h4 mb-1">${doc.title}</h2>
        <p class="diff-note mb-0">Fiktiver CMS-Text mit absichtlich eingesetztem generischem Maskulinum</p>
      </div>
      <span class="badge rounded-pill badge-soft px-3 py-2">${state.gendered ? 'Gender-Regeln aktiv' : 'Originaltext sichtbar'}</span>
    `;

    const pre = document.createElement('pre');
    pre.textContent = processed.text;

    article.appendChild(headline);
    article.appendChild(pre);
    container.appendChild(article);
  });

  state.removedTokens = removedSum;
  updateStatus();
}

function updateStatus() {
  document.getElementById('gender-status').textContent = state.gendered ? 'Gender-Script aktiv' : 'Gender-Script inaktiv';
  document.getElementById('security-status').textContent = `${state.removedTokens} potenzielle Code-Fragmente entfernt`;
  document.getElementById('dir-status').textContent = state.direction.toUpperCase();
}

function setDirection(dir) {
  state.direction = dir === 'rtl' ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('dir', state.direction);
  document.documentElement.setAttribute('lang', 'de');
  document.getElementById('direction-select').value = state.direction;
  updateStatus();
}

function renderSecurityPreview() {
  const sampleInput = document.getElementById('sample-input').value;
  const preview = sanitizeAuthorText(sampleInput);
  document.getElementById('sample-output').textContent = preview.cleaned || 'Kein bereinigter Text vorhanden.';
  document.getElementById('sample-removed').textContent = `${preview.removed} Fragmente entfernt`;
}

function initializeFromParams() {
  const params = new URLSearchParams(window.location.search);
  const dir = params.get('dir');
  const autorun = params.get('autorun');

  if (dir) {
    setDirection(dir);
  } else {
    setDirection('ltr');
  }

  if (autorun === 'gender') {
    state.gendered = true;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  initializeFromParams();
  renderDocuments();
  renderSecurityPreview();

  document.getElementById('gender-button').addEventListener('click', () => {
    state.gendered = !state.gendered;
    renderDocuments();
  });

  document.getElementById('reset-button').addEventListener('click', () => {
    state.gendered = false;
    renderDocuments();
  });

  document.getElementById('direction-select').addEventListener('change', (event) => {
    setDirection(event.target.value);
  });

  document.getElementById('sample-input').addEventListener('input', renderSecurityPreview);
});
