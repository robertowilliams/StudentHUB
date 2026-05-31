/**
 * linkedinParser.js
 *
 * Parses a LinkedIn PDF resume into structured JSON using only regex and
 * heuristic rules — no LLM required.
 *
 * Why this works without an LLM
 * ─────────────────────────────
 * LinkedIn generates PDFs with a fixed two-column layout and a fixed set of
 * section headers.  When pdf-parse extracts text it outputs:
 *   1. Left-sidebar sections first (Contact → Skills → Languages →
 *      Certifications → Honors-Awards → Publications)
 *   2. Main-column sections next  (Name → Headline → Location →
 *      Summary → Experience → Education)
 *
 * This predictable ordering lets us:
 *   • Split the text on known section headers          → labelled blocks
 *   • Apply section-specific rules (regex, line-count) → structured fields
 */

// ── Section headers (exact strings LinkedIn uses) ─────────────────────────────
const SIDEBAR_SECTIONS  = ['Contact','Top Skills','Languages','Certifications','Honors-Awards','Publications'];
const MAIN_SECTIONS     = ['Summary','Experience','Education'];
const ALL_SECTIONS      = new Set([...SIDEBAR_SECTIONS, ...MAIN_SECTIONS]);

// ── Regex patterns ─────────────────────────────────────────────────────────────
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
const MONTH_ALT  = MONTHS.join('|');
const DATE_PART  = `(?:(?:${MONTH_ALT})\\s+)?\\d{4}|Present`;

// Matches "January 2026 - Present (5 months)" or "2020 - 2020 (less than a year)"
const DATE_RANGE_RE  = new RegExp(
  `(${DATE_PART})\\s*[-–]\\s*(${DATE_PART})(?:\\s*\\([^)]+\\))?`, 'i'
);
const EMAIL_RE       = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE       = /\+?[\d][\d\s\-().]{8,}/;
const LINKEDIN_RE    = /(?:www\.)?linkedin\.com\/in\/[\w-]+/i;
const PAGE_MARKER_RE = /^Page\s+\d+\s+of\s+\d+$/i;
const CREDENTIALS_RE = /\b(M\.?Sc\.?|Ph\.?D\.?|MBA|M\.?D\.?|B\.?Sc\.?|M\.?Eng\.?|J\.?D\.?)\b/;

// ── Main export ───────────────────────────────────────────────────────────────
/**
 * @param {string} rawText  — text returned by pdf-parse
 * @returns {object}        — structured profile data
 */
export function parseLinkedIn(rawText) {
  // ── Step 1: clean & split into lines ────────────────────────────────────────
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l && !PAGE_MARKER_RE.test(l));

  // ── Step 2: find first occurrence of each section header ────────────────────
  const sectionIdx = {}; // header → line index
  for (let i = 0; i < lines.length; i++) {
    if (ALL_SECTIONS.has(lines[i]) && !(lines[i] in sectionIdx)) {
      sectionIdx[lines[i]] = i;
    }
  }

  /** Return lines belonging to a section (header+1 → next section header) */
  function sectionLines(name) {
    if (!(name in sectionIdx)) return [];
    const start = sections_sortedStarts(sectionIdx[name] + 1);
    const end   = sections_nextStart(sectionIdx[name]);
    return lines.slice(start, end);
  }
  function sections_sortedStarts(from) { return from; }
  function sections_nextStart(afterIdx) {
    const nexts = Object.values(sectionIdx).filter(i => i > afterIdx).sort((a,b)=>a-b);
    return nexts[0] ?? lines.length;
  }

  // ── Step 3: parse sidebar sections ──────────────────────────────────────────
  const contact      = parseContact(sectionLines('Contact'), lines);
  const skills       = joinWrappedLines(sectionLines('Top Skills'));
  const languages    = parseLanguages(sectionLines('Languages'));
  const certifications = joinWrappedLines(sectionLines('Certifications'));
  const honors_awards  = joinWrappedLines(sectionLines('Honors-Awards'));
  const publications   = joinWrappedLines(sectionLines('Publications'));

  // ── Step 4: extract name, headline, location ─────────────────────────────────
  const { full_name, headline, location } = extractIdentity(lines, sectionIdx);

  // ── Step 5: parse main sections ──────────────────────────────────────────────
  const summary    = sectionLines('Summary').join(' ').trim();
  const experience = parseExperience(sectionLines('Experience'));
  const education  = parseEducation(sectionLines('Education'));

  return {
    full_name,
    headline,
    location,
    email:        contact.email,
    phone:        contact.phone,
    linkedin_url: contact.linkedin_url,
    summary,
    skills,
    languages,
    certifications,
    honors_awards,
    publications,
    experience,
    education,
  };
}

// ── Contact parser ─────────────────────────────────────────────────────────────
function parseContact(lines) {
  const result = { email: '', phone: '', linkedin_url: '', location: '' };
  const blob   = lines.join('\n');

  const emailM = blob.match(EMAIL_RE);
  if (emailM) result.email = emailM[0];

  const phoneM = blob.match(PHONE_RE);
  if (phoneM) result.phone = phoneM[0].replace(/\s*\(Mobile\)/i, '').trim();

  // LinkedIn URL may be split across two lines → join before matching
  const joined = lines.join('');
  const liM    = joined.match(LINKEDIN_RE);
  if (liM) result.linkedin_url = liM[0];

  // Location: first line that is not email / phone / URL
  for (const line of lines) {
    if (
      !EMAIL_RE.test(line) &&
      !PHONE_RE.test(line) &&
      !LINKEDIN_RE.test(line) &&
      !/linkedin/i.test(line) &&
      line.length > 3
    ) {
      result.location = line;
      break;
    }
  }
  return result;
}

// ── Language parser ────────────────────────────────────────────────────────────
// Input lines look like: "Portuguese (Native or Bilingual)"
function parseLanguages(lines) {
  return lines
    .filter(l => l.includes('('))
    .map(l => {
      const m = l.match(/^(.+?)\s*\((.+?)\)/);
      return m
        ? { name: m[1].trim(), proficiency: m[2].trim() }
        : { name: l, proficiency: '' };
    });
}

// ── Identity extraction ────────────────────────────────────────────────────────
// The headline is the longest line containing "|" between sidebar and Summary.
// The name is 1-2 lines immediately preceding the headline.
function extractIdentity(lines, sectionIdx) {
  const summaryAt = sectionIdx['Summary'] ?? lines.length;

  // Find headline (line with pipe separator, before Summary)
  let headlineAt = -1;
  for (let i = summaryAt - 1; i >= 0; i--) {
    if (lines[i].includes('|') && lines[i].length > 15) {
      headlineAt = i;
      break;
    }
  }

  let full_name = '';
  let headline  = headlineAt >= 0 ? lines[headlineAt] : '';
  let location  = '';

  if (headlineAt >= 0) {
    // Location: line after headline if it's short and before Summary
    const afterH = lines[headlineAt + 1];
    if (afterH && headlineAt + 1 < summaryAt && !afterH.includes('|') && afterH.length < 60) {
      location = afterH;
    }

    // Find the credential line (M.Sc., Ph.D., …) just before headline — it anchors the name
    let credAt = -1;
    for (let i = headlineAt - 1; i >= Math.max(0, headlineAt - 5); i--) {
      if (CREDENTIALS_RE.test(lines[i])) { credAt = i; break; }
    }

    if (credAt >= 0) {
      // Name = (line before credential line) + credential line
      const part1 = credAt > 0 ? lines[credAt - 1] : '';
      const part2 = lines[credAt];

      // Part1 might be prefixed with publication wrap text (e.g. "A Community-Roberto…")
      // Extract the actual name: last run of title-cased words
      const cleaned = (part1 + ' ' + part2).trim();
      const nameMatch = cleaned.match(/([A-ZÁÉÍÓÚ][a-záéíóú]+(?:\s+[A-ZÁÉÍÓÚ][a-záéíóú]+){1,6}(?:,?\s*[A-Z][a-z]{0,5}\.?)*)\s*$/);
      full_name = nameMatch ? nameMatch[1].trim() : cleaned;
    } else {
      // Fallback: 1-2 lines before headline
      const parts = [];
      for (let i = headlineAt - 1; i >= Math.max(0, headlineAt - 2); i--) {
        if (/^[A-Z]/.test(lines[i]) && lines[i].length < 70) parts.unshift(lines[i]);
      }
      full_name = parts.join(' ');
    }
  }

  return { full_name: full_name.trim(), headline, location };
}

// ── Experience parser ──────────────────────────────────────────────────────────
// Pattern per entry:  Company  →  Title  →  DateRange [(Duration)]  →  [Location]  →  bullets…
// Strategy: first find all date-range lines (these are reliable anchors), then
// derive company (2 lines before) and title (1 line before) and bullets (after).
function parseExperience(lines) {
  // Pass 1 — collect anchor positions
  const anchors = []; // { dateIdx }
  for (let i = 0; i < lines.length; i++) {
    if (DATE_RANGE_RE.test(lines[i])) anchors.push(i);
  }

  const entries = [];
  for (let a = 0; a < anchors.length; a++) {
    const dateIdx   = anchors[a];
    const dateStr   = lines[dateIdx];
    const dateMatch = dateStr.match(DATE_RANGE_RE);

    const title   = dateIdx >= 1 ? lines[dateIdx - 1] : '';
    const company = dateIdx >= 2 ? lines[dateIdx - 2] : '';

    // Location: line right after date if it's short and not a sentence
    let bulletStart = dateIdx + 1;
    let location    = '';
    if (bulletStart < lines.length) {
      const cand = lines[bulletStart];
      const isLocation =
        cand.length < 45 &&
        !DATE_RANGE_RE.test(cand) &&
        !/^[A-Z][a-z]+\s+(the|a|an|of|and|for|with|in|by|to)\s/i.test(cand) &&
        !/^(Lead|Develop|Design|Manage|Build|Create|Direct|Serve|Achieve|Conduct|Apply|Support|Filed|Expand|Advance|Architect|Establish)/i.test(cand);
      if (isLocation) { location = cand; bulletStart++; }
    }

    // Bullets: lines from bulletStart until 2 lines before next entry's date
    const bulletEnd = a + 1 < anchors.length
      ? anchors[a + 1] - 2   // stop before next company line
      : lines.length;
    const bullets = lines.slice(bulletStart, Math.max(bulletStart, bulletEnd)).filter(Boolean);

    entries.push({
      company:    company.trim(),
      title:      title.trim(),
      start:      dateMatch ? dateMatch[1].trim() : '',
      end:        dateMatch ? dateMatch[2].trim() : '',
      date_range: dateStr.replace(/\s*\([^)]+\)/, '').trim(),
      location:   location.trim(),
      bullets,
    });
  }
  return entries;
}

// ── Education parser ───────────────────────────────────────────────────────────
// Pattern:  Institution  →  Degree [· (YYYY - YYYY)]  →  [Field if separate line]
function parseEducation(lines) {
  const entries = [];
  let i = 0;
  while (i < lines.length) {
    const institution = lines[i];
    if (!institution || institution.length > 100) { i++; continue; }

    let degree = '';
    let field  = '';
    let years  = '';

    if (i + 1 < lines.length) {
      const next = lines[i + 1];
      // "Master of Science in Computer Science, Big Data Analytics · (2018 - 2020)"
      const yearM = next.match(/\((\d{4}\s*[-–]\s*\d{4})\)/);
      if (yearM) {
        years  = yearM[1].replace('–','-');
        degree = next.replace(/\s*[·•]?\s*\([^)]+\)/, '').trim();
      } else if (DATE_RANGE_RE.test(next)) {
        // Standalone year range on its own line
        years = next;
      } else {
        degree = next;
      }
      i += 2;
      // Optional: field on third line
      if (i < lines.length && !DATE_RANGE_RE.test(lines[i]) && lines[i].length < 60) {
        if (!degree) { degree = lines[i]; i++; }
      }
    } else {
      i++;
    }

    entries.push({ institution, degree, years });
  }
  return entries;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * LinkedIn's narrow sidebar wraps long lines mid-word or mid-phrase.
 * Rules for joining a line to the previous one:
 *   • previous line ends with ","  → joined with space
 *   • previous line ends with "-"  → joined directly (hyphenation)
 *   • current  line starts with lowercase → continuation
 */
function joinWrappedLines(lines) {
  const result = [];
  let buf = '';
  for (const line of lines) {
    if (!buf) {
      buf = line;
    } else if (buf.endsWith('-')) {
      buf = buf.slice(0, -1) + line;         // de-hyphenate
    } else if (buf.endsWith(',') || /^[a-z]/.test(line)) {
      buf = buf + ' ' + line;                // soft wrap
    } else {
      result.push(buf.trim());
      buf = line;
    }
  }
  if (buf) result.push(buf.trim());
  return result.filter(Boolean);
}
