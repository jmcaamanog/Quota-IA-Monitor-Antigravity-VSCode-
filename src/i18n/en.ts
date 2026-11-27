import { AvatarLevel } from '../types';

export interface Labels {
  locale: 'en' | 'es';
  dateLocale: string;
  panelTitle: string;
  panelSubtitle: string;
  multiAiBadge: string;
  refreshBtn: string;
  waitingData: string;
  updatedPrefix: string;
  sourcePrefix: string;
  noDataPrefix: string;
  noDataHint: string;
  remainingWord: string;
  usedSuffix: (used: number) => string;
  resetsAt: string;
  timeLeft: string;
  noUsageYet: string;
  fullQuota: string;
  resetDone: string;
  tooltipHeader: string;
  tooltipAuthor: string;
  tooltipNoData: string;
  tooltipReason: string;
  tooltipColWindow: string;
  tooltipColLeft: string;
  tooltipColResets: string;
  tooltipColIn: string;
  tooltipNoUsage: string;
  tooltipLastNotice: string;
  tooltipOpenPanel: string;
  tooltipRefresh: string;
  tooltipWebsite: string;
  window5h: string;
  window7d: string;
  groupGemini: string;
  groupClaudeGpt: string;
  groupOther: string;
  compactLabel: string;
  avatarPackLabel: string;
  packJmc: string;
  packMinimal: string;
  packCustom: string;
  chooseFolderBtn: string;
  animOnBtn: string;
  animOffBtn: string;
  customMissingWarn: (count: number) => string;
  footerPrefix: string;
  footerWitty: string;
  footerSiteLabel: string;
  errServerNotFound: string;
  errNoQuotaPort: string;
  errNoResponse: string;
  pickPackPlaceholder: string;
  pickPackJmcDesc: string;
  pickPackMinimalDesc: string;
  pickPackCustomDesc: string;
  pickCustomTitle: string;
  pickCustomConfirm: string;
  customSavedMsg: (dir: string) => string;
  customPartialMsg: (missing: number) => string;
  moods: Record<AvatarLevel, string>;
}

export const EN: Labels = {
  locale: 'en',
  dateLocale: 'en-US',
  panelTitle: 'Quota IA Monitor',
  panelSubtitle: 'Multi-AI live quota · Gemini, Claude & GPT (Antigravity & VS Code)',
  multiAiBadge: 'Multi-AI',
  refreshBtn: 'Refresh',
  waitingData: 'Waiting for local Antigravity server…',
  updatedPrefix: 'Updated',
  sourcePrefix: 'Source',
  noDataPrefix: 'No data',
  noDataHint: 'Could not read Antigravity quota yet (run "Antigravity Quota: Run Diagnostics").',
  remainingWord: 'remaining',
  usedSuffix: used => `remaining (${used}% used)`,
  resetsAt: 'Resets',
  timeLeft: 'In',
  noUsageYet: 'Fresh & untouched',
  fullQuota: '100% ready',
  resetDone: 'just reset',
  tooltipHeader: 'Quota IA Monitor (Antigravity & VS Code · Multi-AI)',
  tooltipAuthor: 'by José Manuel Caamaño (JMC)',
  tooltipNoData: 'No Antigravity quota data yet.',
  tooltipReason: 'Reason',
  tooltipColWindow: 'Window',
  tooltipColLeft: 'Left',
  tooltipColResets: 'Resets',
  tooltipColIn: 'In',
  tooltipNoUsage: 'Unused',
  tooltipLastNotice: 'Last notice',
  tooltipOpenPanel: 'Open Dashboard',
  tooltipRefresh: 'Refresh',
  tooltipWebsite: 'jmcaamanog.com',
  window5h: 'Session (5 h)',
  window7d: 'Weekly (7 days)',
  groupGemini: 'Gemini Models',
  groupClaudeGpt: 'Claude & GPT Models',
  groupOther: 'Other Models',
  compactLabel: 'AI',
  avatarPackLabel: 'Avatar',
  packJmc: 'JMC',
  packMinimal: 'Minimal',
  packCustom: 'Custom',
  chooseFolderBtn: 'Folder…',
  animOnBtn: 'Animation: ON',
  animOffBtn: 'Animation: OFF',
  customMissingWarn: count => `Custom pack: ${count} missing image(s) falling back to Minimal.`,
  footerPrefix: 'Crafted locally (zero telemetry!) by',
  footerWitty: 'Watching your AI tokens so you don’t accidentally burn them on a typo.',
  footerSiteLabel: 'jmcaamanog.com',
  errServerNotFound: 'Local Antigravity server not found (is Antigravity open and signed in?)',
  errNoQuotaPort: 'Found the local Antigravity server, but no port returned quota data. Run "Antigravity Quota: Run Diagnostics".',
  errNoResponse: 'No response from the local Antigravity server',
  pickPackPlaceholder: 'Choose the avatar style for your Multi-AI quota panel',
  pickPackJmcDesc: '7 expressive JMC avatars (default signature look)',
  pickPackMinimalDesc: '7 crisp built-in Multi-AI vector SVG orbs',
  pickPackCustomDesc: 'Use your own images (100, 80, 60, 40, 20, 10, 0) from any folder',
  pickCustomTitle: 'Select folder with custom avatar images (100, 80, 60, 40, 20, 10, 0)',
  pickCustomConfirm: 'Use this avatar folder',
  customSavedMsg: dir => `Custom avatars loaded from: ${dir}`,
  customPartialMsg: missing => `Custom folder loaded (${missing} missing level(s) will use Minimal fallback).`,
  moods: {
    100: 'Living the dream! Tokens for days (80–100%)',
    80: 'Cruising smooth, plenty of AI fuel (60–79%)',
    60: 'Halfway there… maybe skip asking it to center a div twice (40–59%)',
    40: 'Careful now, Claude & Gemini are watching (20–39%)',
    20: 'Sweating bullets! Time for tighter prompts (10–19%)',
    10: 'Send help! Running on fumes and hope (1–9%)',
    0: 'Out of gas! Go grab a coffee until reset (0%)',
  },
};
