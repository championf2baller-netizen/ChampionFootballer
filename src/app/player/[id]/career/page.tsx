'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  CircularProgress,
  Container,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  ToggleButtonGroup,
  ToggleButton,
  CardContent,
  Button,
  Menu,
  Select,
  MenuItem,
  ListItemIcon,
  ListItemText,
  FormControl,
  SelectChangeEvent,
  Avatar,
  TextField,
  Slider
} from '@mui/material';
import Image from 'next/image';
import { ArrowUpward, ArrowDownward, Close as CloseIcon } from '@mui/icons-material';
import { Trophy, ChevronDown } from 'lucide-react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import SearchIcon from '@/Components/images/searchicon.png';
import { getAvatarBackgroundColor, getAvatarInitials } from '@/lib/avatarInitials';
import { getPositionShortForm, formatPlayerDisplayName } from '@/lib/playerIdentity';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchPlayerStats, setLeagueFilter, setYearFilter } from '@/lib/features/playerStatsSlice';
import { getPreferredLeagueId } from '@/lib/preferredLeague';
import dayjs from 'dayjs';
import dynamic from 'next/dynamic';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';
import { styled, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useAuth } from '@/lib/useAuth';
import Cookies from 'js-cookie';
import { getAuthToken } from '@/lib/tokenManager';
import { playerAPI } from '@/lib/api';
import CloseButton from '@/Components/CloseButton';
import PageHeader from '@/Components/PageHeader';
import PlayerCareerLoadingSkeleton from '@/Components/loading/PlayerCareerLoadingSkeleton';
import { getApiBaseUrl } from '@/lib/getApiBaseUrl';
import PlayerViewToggle from '../_components/PlayerViewToggle';

const API_BASE_URL = getApiBaseUrl();

// ---------- THEME (Brand) ----------
const themeColors = {
  primary: '#E56A16',
  primaryAlt: '#CF2326',
  gradient: 'linear-gradient(135deg,#E56A16 0%,#CF2326 100%)',
  gradientSoft: 'linear-gradient(135deg,rgba(229,106,22,0.18) 0%,rgba(207,35,38,0.18) 100%)',
  surfaceBase: '#0a0a0a',
  surfaceAlt: '#1a1a1a',
  surfacePanel: '#1a1a1a',
  cardBg: '#1e1e1e',
  border: '#383a3f',
  borderStrong: 'rgba(255,255,255,0.2)',
  text: '#fff',
  textDim: 'rgba(255,255,255,0.7)',
  textFaint: 'rgba(255,255,255,0.5)',
  success: '#4CAF50',
  warn: '#ffb300',
  danger: '#d32f2f',
  // Chart colors matching the image
  chartBar: '#00bfa5',
  chartBarAlt: '#26a69a',
  chartLine: '#e91e63',
  // Additional colors
  teal: '#009688',
  blue: '#2196F3',
  green: '#4CAF50',
  red: '#F44336',
  orange: '#FF9800',
  pink: '#ff69b4',
  cyan: '#00bcd4'
};
// Threshold used for auto switch from weekly to monthly aggregation
const AUTO_SWITCH_THRESHOLD = 26;

const DEFAULT_INFLUENCE_RADAR_DATA = [
  { metric: 'Goals', Player: 0, 'League Avg': 0 },
  { metric: 'Assists', Player: 0, 'League Avg': 0 },
  { metric: 'Clean Sheets', Player: 0, 'League Avg': 0 },
  { metric: 'Impact', Player: 0, 'League Avg': 0 },
  { metric: 'Defence', Player: 0, 'League Avg': 0 },
  { metric: 'Free Kicks', Player: 0, 'League Avg': 0 },
  { metric: 'Penalties', Player: 0, 'League Avg': 0 },
  { metric: 'MOTM Votes', Player: 0, 'League Avg': 0 },
];

const DEFAULT_WIN_LOSS_DATA = [
  { name: 'Won', value: 0, color: '#15b57a', fill: '#15b57a' },
  { name: 'Loss', value: 0, color: '#d22f2f', fill: '#d22f2f' },
  { name: 'Draw', value: 0, color: '#ff4bd2', fill: '#ff4bd2' },
];

// ---------- TYPES ----------
interface PlayerMatchStats {
  id?: string;
  goals?: number;
  assists?: number;
  cleanSheets?: number;
  motmVotes?: number;
  impact?: number;
  defence?: number;
  freeKicks?: number;
  penalties?: number;
  xpAwarded?: number;
  achievementXp?: number;
  // Which achievements (and how much XP each) were unlocked on this match.
  // The backend attributes a whole achievement lump sum to the match that
  // completes it, so the tooltip must show this separately from match XP.
  achievementXpBreakdown?: Array<{ id: string; title: string; xp: number }>;
  result?: 'W' | 'L' | 'D';
}

interface LeagueMatch {
  id: string;
  date: string;
  status?: string;
  end?: string;
  playerStats?: PlayerMatchStats;
  result?: 'W' | 'L' | 'D';
  outcome?: string;
  homeTeamGoals?: number;
  awayTeamGoals?: number;
  homeTeamId?: string;
  homeTeamUsers?: Array<{ id: string; name?: string }>;
  awayTeamUsers?: Array<{ id: string; name?: string }>;
  team1Score?: number;
  team2Score?: number;
  team1Id?: string;
  team1Players?: Array<{ id: string; name?: string; profile?: { name?: string } }>;
  team2Players?: Array<{ id: string; name?: string; profile?: { name?: string } }>; // <â€” added
  homeCaptainId?: string;
  awayCaptainId?: string;
  // Defensive impact vote IDs (captain picks per match)
  homeDefensiveImpactId?: string;
  awayDefensiveImpactId?: string;
  // Added for filtering by selected league
  leagueId?: string;
  seasonId?: string;
}

interface SeasonInfo {
  id: string;
  name: string;
  seasonNumber?: number;
  isActive?: boolean;
  active?: boolean;
  startDate?: string;
  endDate?: string;
  isMember?: boolean;
  membershipStatus?: string;
  memberStatus?: string;
  inviteStatus?: string;
}

interface LeagueWithMatches {
  id: string;
  name?: string;
  userRole?: string;
  matches?: LeagueMatch[];
  active?: boolean;
  archived?: boolean;
  status?: string;
  maxGames?: number;
  computedStatus?: {
    isComplete?: boolean;
    isCompleted?: boolean;
  };
}

const getLeagueRoleTag = (league: any, targetPlayerId?: string): 'Admin' | 'Member' => {
  if (!league) return 'Member';
  const leagueId = String(league.id || league._id || '').trim();

  // 1. Check explicit userRole property on league (if set to ADMIN / SUPER_ADMIN)
  const uRole = String(league.userRole || '').toUpperCase();
  if (uRole === 'ADMIN' || uRole === 'SUPER_ADMIN') return 'Admin';

  // 2. Check logged-in user in localStorage & auth storage
  if (typeof window !== 'undefined') {
    try {
      const keys = ['user', 'currentUser', 'userData'];
      for (const k of keys) {
        const str = localStorage.getItem(k);
        if (!str) continue;
        const u = JSON.parse(str);
        if (!u) continue;
        const currentUserId = String(u.id || u._id || u.userId || u.user_id || '').trim();
        const adminArr = u.adminLeagues || u.administeredLeagues || u.admin_leagues || [];
        if (Array.isArray(adminArr) && adminArr.some((al: any) => {
          const alId = String(al?.id || al?._id || al || '').trim();
          return alId && alId === leagueId;
        })) {
          return 'Admin';
        }
        const creatorId = String(league.adminId || league.createdById || league.creatorId || league.userId || league.admin || '').trim();
        if (currentUserId && creatorId && creatorId === currentUserId) {
          return 'Admin';
        }
      }
    } catch { }
  }

  // 3. Check target player ID or league object administrator arrays / creator fields
  const pId = String(targetPlayerId || '').trim();
  if (pId) {
    const adminArr = league.administrators || league.administeredBy || league.adminUsers || league.administeredLeagues || [];
    if (Array.isArray(adminArr) && adminArr.some((a: any) => {
      const aId = String(a?.id || a?._id || a || '').trim();
      return aId && aId === pId;
    })) {
      return 'Admin';
    }
    const adminIds = league.adminIds || league.administratorIds || [];
    if (Array.isArray(adminIds) && adminIds.some((id: any) => String(id || '').trim() === pId)) {
      return 'Admin';
    }
    const creatorId = String(league.adminId || league.createdById || league.creatorId || league.userId || league.admin || '').trim();
    if (creatorId && creatorId === pId) {
      return 'Admin';
    }
  }

  // 4. Also check logged-in user ID against league administrators array / adminIds
  if (typeof window !== 'undefined') {
    try {
      const userStr = localStorage.getItem('user') || localStorage.getItem('currentUser');
      if (userStr) {
        const u = JSON.parse(userStr);
        const currentUserId = String(u?.id || u?._id || u?.userId || u?.user_id || '').trim();
        if (currentUserId) {
          const adminArr = league.administrators || league.administeredBy || league.adminUsers || league.administeredLeagues || [];
          if (Array.isArray(adminArr) && adminArr.some((a: any) => String(a?.id || a?._id || a || '').trim() === currentUserId)) {
            return 'Admin';
          }
          const adminIds = league.adminIds || league.administratorIds || [];
          if (Array.isArray(adminIds) && adminIds.some((id: any) => String(id || '').trim() === currentUserId)) {
            return 'Admin';
          }
        }
      }
    } catch { }
  }

  return 'Member';
};
interface PlayerStatsData {
  player?: { rating?: number; xp?: number; name?: string; position?: string };
  leagues?: LeagueWithMatches[];
  years?: Array<number | string>;
  allYears?: Array<number | string>;
}

const getLeagueCreatedYear = (l: {
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
  matches?: Array<{ date?: string }>;
  seasons?: Array<{ startDate?: string; endDate?: string }>;
}): string | null => {
  if (!l) return null;

  if (l.createdAt) {
    const y = dayjs(l.createdAt).year();
    if (Number.isFinite(y) && y >= 1900 && y <= 3000) return String(y);
  }

  let earliest: number | null = null;
  if (Array.isArray(l.matches)) {
    l.matches.forEach((m) => {
      if (m?.date) {
        const y = dayjs(m.date).year();
        if (Number.isFinite(y) && y >= 1900 && y <= 3000) {
          if (earliest === null || y < earliest) earliest = y;
        }
      }
    });
  }
  if (Array.isArray(l.seasons)) {
    l.seasons.forEach((s) => {
      if (s?.startDate) {
        const y = dayjs(s.startDate).year();
        if (Number.isFinite(y) && y >= 1900 && y <= 3000) {
          if (earliest === null || y < earliest) earliest = y;
        }
      }
    });
  }
  if (l.updatedAt) {
    const y = dayjs(l.updatedAt).year();
    if (Number.isFinite(y) && y >= 1900 && y <= 3000) {
      if (earliest === null || y < earliest) earliest = y;
    }
  }

  const idStr = String((l as any).id || (l as any)._id || '').trim();
  if (/^[0-9a-fA-F]{24}$/.test(idStr)) {
    const timestamp = parseInt(idStr.substring(0, 8), 16) * 1000;
    const y = dayjs(timestamp).year();
    if (Number.isFinite(y) && y >= 1900 && y <= 3000) {
      if (earliest === null || y < earliest) earliest = y;
    }
  }

  return earliest !== null ? String(earliest) : null;
};

const getLeagueYears = (l: {
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
  matches?: Array<{ date?: string }>;
  seasons?: Array<{ startDate?: string; endDate?: string }>;
}): string[] => {
  if (!l) return [];
  const years = new Set<string>();
  const createdY = getLeagueCreatedYear(l);
  if (createdY) years.add(createdY);

  if (Array.isArray(l.matches)) {
    l.matches.forEach((m) => {
      if (m?.date) {
        const y = dayjs(m.date).year();
        if (Number.isFinite(y) && y >= 1900 && y <= 3000) years.add(String(y));
      }
    });
  }

  if (Array.isArray(l.seasons)) {
    l.seasons.forEach((s) => {
      if (s?.startDate) {
        const y = dayjs(s.startDate).year();
        if (Number.isFinite(y) && y >= 1900 && y <= 3000) years.add(String(y));
      }
      if (s?.endDate) {
        const y = dayjs(s.endDate).year();
        if (Number.isFinite(y) && y >= 1900 && y <= 3000) years.add(String(y));
      }
    });
  }

  return Array.from(years);
};

const getLeagueCreatedTimestamp = (l: any): number => {
  if (!l) return 0;
  const rawDate = l.createdAt || l.created_at || l.createdDate || l.date || l.updatedAt;
  if (rawDate) {
    const t = new Date(rawDate).getTime();
    if (Number.isFinite(t) && t > 0) return t;
  }
  const idStr = String(l.id || l._id || '').trim();
  if (/^[0-9a-fA-F]{24}$/.test(idStr)) {
    const timestamp = parseInt(idStr.substring(0, 8), 16) * 1000;
    if (Number.isFinite(timestamp) && timestamp > 0) return timestamp;
  }
  if (Array.isArray(l.matches) && l.matches.length > 0) {
    const matchDates = l.matches
      .map((m: any) => new Date(m?.date || m?.createdAt || 0).getTime())
      .filter((t: number) => Number.isFinite(t) && t > 0);
    if (matchDates.length > 0) {
      return Math.max(...matchDates);
    }
  }
  return 0;
};

const isLeagueInYear = (l: LeagueWithMatches, yearStr: string): boolean => {
  if (!yearStr || yearStr === 'all') return true;
  const createdY = getLeagueCreatedYear(l);
  if (createdY === yearStr) return true;
  return getLeagueYears(l).includes(yearStr);
};

const isLeagueValidForPerformance = (l: LeagueWithMatches): boolean => {
  if (!l || !l.id) return false;
  const isDeleted = Boolean((l as any).deleted) || Boolean((l as any).isDeleted) || String((l as any).status || '').toLowerCase() === 'deleted';
  if (isDeleted) return false;

  const isArchived = Boolean(l.archived) || String((l as any).archived) === 'true' || String((l as any).status || '').toLowerCase() === 'archived';
  if (isArchived) return false;

  return true;
};

const isLeagueActiveForFilter = isLeagueValidForPerformance;

// Helper to safely extract name without using any
type MaybeNameObj = { name?: unknown };
type MaybeRoot = { playerName?: unknown; player?: MaybeNameObj; profile?: MaybeNameObj };
const extractPlayerName = (input: unknown): string => {
  const r = input as MaybeRoot | undefined;
  if (typeof r?.playerName === 'string') return r.playerName;
  const pName = r?.player?.name;
  if (typeof pName === 'string') return pName;
  const prName = r?.profile?.name;
  if (typeof prName === 'string') return prName;
  return '';
};

const getSeasonSortScore = (season: SeasonInfo): number => {
  if (typeof season.seasonNumber === 'number' && Number.isFinite(season.seasonNumber)) {
    return season.seasonNumber;
  }
  const label = String(season.name || '');
  const yearHits = label.match(/\b(19|20)\d{2}\b/g);
  if (yearHits && yearHits.length > 0) return Number(yearHits[yearHits.length - 1]);
  const startTs = season.startDate ? Date.parse(season.startDate) : NaN;
  if (Number.isFinite(startTs)) return startTs;
  const endTs = season.endDate ? Date.parse(season.endDate) : NaN;
  if (Number.isFinite(endTs)) return endTs;
  return -1;
};

const sortSeasonsLatestFirst = (seasonList: SeasonInfo[]): SeasonInfo[] =>
  [...seasonList].sort((a, b) => {
    const aScore = getSeasonSortScore(a);
    const bScore = getSeasonSortScore(b);
    if (aScore !== bScore) return bScore - aScore;
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return String(b.name || '').localeCompare(String(a.name || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

const sameId = (a: unknown, b: unknown): boolean =>
  String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

function resolveProfileImageUrl(value: string | null | undefined): string | null {
  const raw = String(value ?? '').trim();
  if (!raw || raw === 'null' || raw === 'undefined') return null;

  if (
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('//') ||
    raw.startsWith('data:') ||
    raw.startsWith('blob:')
  ) {
    return raw;
  }

  const apiBase = String(process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  if (!apiBase) return raw.startsWith('/') ? raw : `/${raw}`;

  return `${apiBase}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

const isSeasonExplicitlyDeclined = (season: SeasonInfo): boolean => {
  const statusTokens = [
    season.membershipStatus,
    season.memberStatus,
    season.inviteStatus,
  ]
    .map((token) => String(token || '').trim().toLowerCase())
    .filter(Boolean);
  return statusTokens.some((token) => token.includes('declin') || token.includes('reject'));
};

const isSeasonActiveLike = (season: SeasonInfo): boolean => {
  if (season.isActive === true || season.active === true) return true;
  const endDate = String(season.endDate || '').trim();
  return !endDate;
};

const formatSeasonDisplayLabel = (season: SeasonInfo): string => {
  if (typeof season.seasonNumber === 'number' && Number.isFinite(season.seasonNumber) && season.seasonNumber > 0) {
    return `Season ${season.seasonNumber}`;
  }
  const raw = String(season.name || '').trim();
  if (!raw) return 'Season';
  const numberHit = raw.match(/season\s*#?\s*(\d+)/i);
  if (numberHit?.[1]) return `Season ${numberHit[1]}`;
  return raw;
};

const normalizeSeasonInfo = (season: unknown): SeasonInfo | null => {
  if (!season || typeof season !== 'object') return null;
  const source = season as Record<string, unknown>;
  const id = String(source.id ?? source._id ?? '').trim();
  if (!id) return null;

  const seasonNumberRaw = source.seasonNumber;
  const parsedSeasonNumber = typeof seasonNumberRaw === 'number'
    ? seasonNumberRaw
    : typeof seasonNumberRaw === 'string' && seasonNumberRaw.trim()
      ? Number(seasonNumberRaw)
      : undefined;
  const seasonNumber = typeof parsedSeasonNumber === 'number' && Number.isFinite(parsedSeasonNumber)
    ? parsedSeasonNumber
    : undefined;

  const name = typeof source.name === 'string' && source.name.trim()
    ? source.name.trim()
    : (seasonNumber && seasonNumber > 0 ? `Season ${seasonNumber}` : 'Season');

  const toOptionalBool = (value: unknown): boolean | undefined => {
    if (value === true || value === 'true' || value === 1 || value === '1') return true;
    if (value === false || value === 'false' || value === 0 || value === '0') return false;
    return undefined;
  };

  return {
    id,
    name,
    seasonNumber,
    startDate: typeof source.startDate === 'string' ? source.startDate : undefined,
    endDate: typeof source.endDate === 'string' ? source.endDate : undefined,
    isMember: toOptionalBool(source.isMember),
    isActive: toOptionalBool(source.isActive),
    active: toOptionalBool(source.active),
    membershipStatus: typeof source.membershipStatus === 'string' ? source.membershipStatus : undefined,
    memberStatus: typeof source.memberStatus === 'string' ? source.memberStatus : undefined,
    inviteStatus: typeof source.inviteStatus === 'string' ? source.inviteStatus : undefined,
  };
};

// Row used for weekly / monthly aggregation
// NOTE: a row is one DATE (weekly mode) or one MONTH (monthly mode), not one
// match. totalPoints is the sum for that bucket, so it can be far larger
// than any single match's XP — e.g. match XP + a 400 XP achievement
// unlocked on that date. Keep the two parts separate so the tooltip can
// explain the total instead of looking like one impossible match.
interface PerformanceRow {
  key: string;
  label: string;
  year: string;
  matches: number;
  totalPoints: number;
  matchPoints: number;
  achievementPoints: number;
  achievementNames: string[];
  avgPoints: number;
  cumulativePoints: number;
}

interface InfluenceEntry {
  metric: string;
  value: number;
  scaled: number;
}

// Replace the empty extending interface with a type alias to satisfy eslint
type StrengthEntry = InfluenceEntry;

interface LeagueComparisonRow {
  metric: string;
  yourTotal: number;
  yourDisplay: string;
  leagueAverage: number;
  leagueDisplay: string;
}

type LeagueMetricValues = {
  goals: number;
  assists: number;
  cleanSheets: number;
  defence: number;
  motmVotes: number;
  defensiveImpactVotes: number;
  impact: number;
  expectedGoals?: number;
  expectedAssists?: number;
  expectedCleanSheets?: number;
  winRate?: number;
  wins?: number;
  maxSingleGoals?: number;
  maxSingleAssists?: number;
  maxSingleMotmVotes?: number;
};

type CardLeagueScope = 'all' | 'current';

// ---------- RECHARTS READY ----------

// ---------- STYLED COMPONENTS ----------
const GlassCard = styled(Paper)(() => ({
  background: themeColors.cardBg,
  border: `1px solid ${themeColors.border}`,
  borderRadius: 8,
  position: 'relative',
  overflow: 'hidden',
  boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
}));

const SectionHeader = styled(Box)(() => ({
  background: themeColors.primary,
  padding: '8px 16px',
  borderRadius: '6px 6px 0 0',
  marginBottom: 0,
}));

const SectionTitle = styled(Typography)(() => ({
  fontWeight: 'bold',
  fontSize: 14,
  color: themeColors.text,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
}));

// Filter dropdown styled button
const FilterButton = styled(Button)(() => ({
  background: '#2a2a2a',
  color: themeColors.text,
  border: `1px solid ${themeColors.border}`,
  borderRadius: 4,
  padding: '6px 16px',
  fontSize: 12,
  fontWeight: 500,
  textTransform: 'none',
  minWidth: 100,
  '&:hover': {
    background: '#3a3a3a',
    borderColor: themeColors.primary,
  },
  '& .MuiButton-endIcon': {
    marginLeft: 4,
  }
}));

// Chip toggle button
const ChipToggle = styled(Button)<{ active?: boolean }>(({ active }) => ({
  background: active ? themeColors.primary : '#2a2a2a',
  color: themeColors.text,
  border: 'none',
  borderRadius: 4,
  padding: '4px 12px',
  fontSize: 11,
  fontWeight: 600,
  textTransform: 'none',
  minWidth: 'auto',
  '&:hover': {
    background: active ? themeColors.primary : '#3a3a3a',
  },
}));

// Impact Table Row Builder (matching Flutter UI)
const ImpactRow = ({ title, value, change, up }: {
  title: string;
  value: string;
  change: string;
  up: boolean;
}) => (
  <TableRow>
    <TableCell sx={{ fontSize: 12, fontWeight: 500, py: 1, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{title}</TableCell>
    <TableCell align="center" sx={{ fontSize: 12, py: 1, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{value}</TableCell>
    <TableCell align="center" sx={{ fontSize: 12, py: 1, color: up ? themeColors.success : themeColors.danger, fontWeight: 500, borderBottom: `1px solid ${themeColors.border}` }}>
      {change}
    </TableCell>
    <TableCell align="center" sx={{ py: 1, borderBottom: `1px solid ${themeColors.border}` }}>
      {up ? <ArrowUpward sx={{ fontSize: 14, color: themeColors.success }} /> : <ArrowDownward sx={{ fontSize: 14, color: themeColors.danger }} />}
    </TableCell>
  </TableRow>
);

// Strength Table Row Builder
const StrengthRow = ({ title, you, diff, up, showComparison }: {
  title: string;
  you: string;
  diff?: string;
  up?: boolean;
  showComparison: boolean;
}) => (
  <TableRow>
    <TableCell sx={{ fontSize: 12, fontWeight: 500, py: 1, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{title}</TableCell>
    <TableCell align="center" sx={{ fontSize: 12, py: 1, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{you}</TableCell>
    {showComparison && (
      <TableCell align="center" sx={{ py: 1, borderBottom: `1px solid ${themeColors.border}` }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Typography sx={{ fontSize: 12, color: up ? themeColors.success : themeColors.danger, fontWeight: 500 }}>
            {diff}
          </Typography>
          {up ? <ArrowUpward sx={{ fontSize: 14, color: themeColors.success }} /> : <ArrowDownward sx={{ fontSize: 14, color: themeColors.danger }} />}
        </Box>
      </TableCell>
    )}
  </TableRow>
);

// Helper to extract a display name from a player-like object
// const extractPlayerDisplayName = (p: { id: string; name?: string; profile?: { name?: string } } | undefined): string =>
//   (p?.name || p?.profile?.name || p?.id || '').trim();

// ---------- HELPERS ----------
function calcPoints(ps: PlayerMatchStats | undefined): number {
  if (!ps) return 0;
  // Canonical dashboard points = per-match XP + achievement XP unlocked on that match.
  const matchXp = typeof ps.xpAwarded === 'number' ? ps.xpAwarded : 0;
  const achXp = typeof ps.achievementXp === 'number' ? ps.achievementXp : 0;
  return matchXp + achXp;
}

// Split of calcPoints(): match XP alone (what the match report shows) and
// achievement XP alone (lump sums unlocked on that match, e.g. 400 XP).
function calcMatchPoints(ps: PlayerMatchStats | undefined): number {
  if (!ps) return 0;
  return typeof ps.xpAwarded === 'number' ? ps.xpAwarded : 0;
}

function calcAchievementPoints(ps: PlayerMatchStats | undefined): number {
  if (!ps) return 0;
  return typeof ps.achievementXp === 'number' ? ps.achievementXp : 0;
}

function calcAchievementNames(ps: PlayerMatchStats | undefined): string[] {
  if (!ps || !Array.isArray(ps.achievementXpBreakdown)) return [];
  return ps.achievementXpBreakdown
    .filter((e) => e && typeof e.xp === 'number' && e.xp > 0)
    .map((e) => `${e.title || e.id} (+${e.xp})`);
}

const toRoundedInt = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
};

const toStatNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const formatXpWithCommas = (value: unknown): string => {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? '');
  return Math.round(n).toLocaleString('en-US');
};

const getNiceCumulativeScale = (rawMax: number): { max: number; ticks: number[] } => {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return { max: 100, ticks: [0, 25, 50, 75, 100] };
  }
  const target = rawMax * 1.05;
  const roughStep = target / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(roughStep, 1))));
  const normalized = roughStep / magnitude;
  let niceFactor = 1;
  if (normalized <= 1) niceFactor = 1;
  else if (normalized <= 1.25) niceFactor = 1.25;
  else if (normalized <= 1.5) niceFactor = 1.5;
  else if (normalized <= 2) niceFactor = 2;
  else if (normalized <= 2.5) niceFactor = 2.5;
  else if (normalized <= 5) niceFactor = 5;
  else niceFactor = 10;
  const step = Math.max(1, Math.ceil(niceFactor * magnitude));
  const max = step * 4;
  return { max, ticks: [0, step, step * 2, step * 3, max] };
};

const createEmptyLeagueMetrics = (): LeagueMetricValues => ({
  goals: 0,
  assists: 0,
  cleanSheets: 0,
  defence: 0,
  motmVotes: 0,
  defensiveImpactVotes: 0,
  impact: 0,
  expectedGoals: 0,
  expectedAssists: 0,
  expectedCleanSheets: 0,
  winRate: 0,
  wins: 0,
  maxSingleGoals: 0,
  maxSingleAssists: 0,
  maxSingleMotmVotes: 0,
});

const averageLeagueMetrics = (entries: Array<LeagueMetricValues | null | undefined>): LeagueMetricValues | null => {
  const metricKeys: Array<keyof LeagueMetricValues> = [
    'goals', 'assists', 'cleanSheets', 'defence', 'motmVotes', 'defensiveImpactVotes', 'impact',
    'expectedGoals', 'expectedAssists', 'expectedCleanSheets', 'winRate', 'wins',
    'maxSingleGoals', 'maxSingleAssists', 'maxSingleMotmVotes'
  ];
  const validEntries = entries.filter((entry): entry is LeagueMetricValues => Boolean(entry));
  if (validEntries.length === 0) return null;

  const totals = createEmptyLeagueMetrics();
  validEntries.forEach((entry) => {
    metricKeys.forEach((key) => {
      totals[key] = (totals[key] || 0) + toStatNumber(entry[key]);
    });
  });

  const count = validEntries.length;
  return metricKeys.reduce((acc, key) => {
    acc[key] = Number(((totals[key] || 0) / count).toFixed(2));
    return acc;
  }, createEmptyLeagueMetrics());
};

const normalizeLeagueMetrics = (entry: unknown): LeagueMetricValues | null => {
  if (!entry || typeof entry !== 'object') return null;
  const record = entry as Partial<Record<keyof LeagueMetricValues, unknown>>;
  return {
    goals: toStatNumber(record.goals),
    assists: toStatNumber(record.assists),
    cleanSheets: toStatNumber(record.cleanSheets),
    defence: toStatNumber(record.defence),
    motmVotes: toStatNumber(record.motmVotes),
    defensiveImpactVotes: toStatNumber(record.defensiveImpactVotes),
    impact: toStatNumber(record.impact),
    expectedGoals: toStatNumber(record.expectedGoals),
    expectedAssists: toStatNumber(record.expectedAssists),
    expectedCleanSheets: toStatNumber(record.expectedCleanSheets),
    winRate: record.winRate !== undefined ? toStatNumber(record.winRate) : undefined,
    wins: record.wins !== undefined ? toStatNumber(record.wins) : undefined,
    maxSingleGoals: record.maxSingleGoals !== undefined ? toStatNumber(record.maxSingleGoals) : undefined,
    maxSingleAssists: record.maxSingleAssists !== undefined ? toStatNumber(record.maxSingleAssists) : undefined,
    maxSingleMotmVotes: record.maxSingleMotmVotes !== undefined ? toStatNumber(record.maxSingleMotmVotes) : undefined,
  };
};

const averageLeagueMetricsFromPlayerMap = (players: unknown): LeagueMetricValues | null => {
  const playerEntries = Array.isArray(players)
    ? players
    : (players && typeof players === 'object' ? Object.values(players as Record<string, unknown>) : []);

  const normalized = playerEntries
    .map(normalizeLeagueMetrics)
    .filter((entry): entry is LeagueMetricValues => Boolean(entry));

  return averageLeagueMetrics(normalized);
};

const resolveLeagueAverageFromPayload = (payload: unknown): LeagueMetricValues => {
  if (!payload || typeof payload !== 'object') return createEmptyLeagueMetrics();
  const record = payload as Record<string, any>;

  const totalPlayers = toStatNumber(record.totalPlayers) || 1;
  const totals = record.leagueTotals;
  const avg = record.leagueAvg || {};

  if (avg && typeof avg === 'object' && avg.expectedGoals !== undefined) {
    return {
      goals: toStatNumber(avg.goals),
      assists: toStatNumber(avg.assists),
      cleanSheets: toStatNumber(avg.cleanSheets),
      defence: toStatNumber(avg.defence),
      motmVotes: toStatNumber(avg.motmVotes),
      defensiveImpactVotes: toStatNumber(avg.defensiveImpactVotes),
      impact: toStatNumber(avg.impact),
      expectedGoals: toStatNumber(avg.expectedGoals),
      expectedAssists: toStatNumber(avg.expectedAssists),
      expectedCleanSheets: toStatNumber(avg.expectedCleanSheets),
      winRate: toStatNumber(avg.winRate),
      wins: toStatNumber(avg.wins),
      maxSingleGoals: toStatNumber(avg.maxSingleGoals),
      maxSingleAssists: toStatNumber(avg.maxSingleAssists),
      maxSingleMotmVotes: toStatNumber(avg.maxSingleMotmVotes),
    };
  }

  if (totals && typeof totals === 'object') {
    const totalMatches = Math.max(toStatNumber(totals.matches), 1);
    return {
      goals: toStatNumber(totals.goals) / totalPlayers,
      assists: toStatNumber(totals.assists) / totalPlayers,
      cleanSheets: toStatNumber(totals.cleanSheets) / totalPlayers,
      defence: toStatNumber(totals.defence) / totalPlayers,
      motmVotes: toStatNumber(totals.motmVotes) / totalPlayers,
      defensiveImpactVotes: toStatNumber(totals.defensiveImpactVotes) / totalPlayers,
      impact: toStatNumber(avg.impact),
      expectedGoals: toStatNumber(totals.goals) / totalMatches,
      expectedAssists: toStatNumber(totals.assists) / totalMatches,
      expectedCleanSheets: toStatNumber(totals.cleanSheets) / totalMatches,
      winRate: totals.wins !== undefined ? (toStatNumber(totals.wins) / totalMatches) * 100 : avg.winRate,
      wins: totals.wins !== undefined ? toStatNumber(totals.wins) / totalPlayers : 0,
      maxSingleGoals: toStatNumber(avg.maxSingleGoals),
      maxSingleAssists: toStatNumber(avg.maxSingleAssists),
      maxSingleMotmVotes: toStatNumber(avg.maxSingleMotmVotes),
    };
  }

  // Fallback 1: Calculate from record.playerTotals
  if (record.playerTotals && typeof record.playerTotals === 'object') {
    const playersTotalsList = Object.values(record.playerTotals);
    const count = playersTotalsList.length || 1;
    const sum = createEmptyLeagueMetrics();
    let totalMatches = 0;
    let totalWins = 0;
    playersTotalsList.forEach((pt: any) => {
      if (!pt) return;
      sum.goals += toStatNumber(pt.goals);
      sum.assists += toStatNumber(pt.assists);
      sum.cleanSheets += toStatNumber(pt.cleanSheets);
      sum.defence += toStatNumber(pt.defence);
      sum.motmVotes += toStatNumber(pt.motmVotes);
      sum.defensiveImpactVotes += toStatNumber(pt.defensiveImpactVotes);
      sum.impact += toStatNumber(pt.impact);
      totalMatches += toStatNumber(pt.matches);
      totalWins += toStatNumber(pt.wins || 0);
    });
    const finalMatches = Math.max(totalMatches, 1);
    return {
      goals: sum.goals / count,
      assists: sum.assists / count,
      cleanSheets: sum.cleanSheets / count,
      defence: sum.defence / count,
      motmVotes: sum.motmVotes / count,
      defensiveImpactVotes: sum.defensiveImpactVotes / count,
      impact: avg.impact !== undefined ? toStatNumber(avg.impact) : sum.impact / count,
      expectedGoals: sum.goals / finalMatches,
      expectedAssists: sum.assists / finalMatches,
      expectedCleanSheets: sum.cleanSheets / finalMatches,
      winRate: (totalWins / finalMatches) * 100,
      wins: totalWins / count,
    };
  }

  // Fallback 2: Legacy per-match logic
  const fromLeagueAverage = normalizeLeagueMetrics(record.leagueAvg);
  if (fromLeagueAverage) return fromLeagueAverage;

  const fromPlayers = averageLeagueMetricsFromPlayerMap(record.players);
  if (fromPlayers) return fromPlayers;

  return createEmptyLeagueMetrics();
};

const formatStatDecimal = (value: number, suffix = ''): string => {
  const rounded = Math.round(toStatNumber(value) * 10) / 10;
  const display = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${display}${suffix}`;
};

function resolveResultForPlayer(match: LeagueMatch, playerId?: string): 'W' | 'L' | 'D' | null {
  const explicit = match.playerStats?.result || match.result || match.outcome;
  if (explicit) {
    const up = String(explicit).toUpperCase();
    if (up === 'W' || up === 'WIN') return 'W';
    if (up === 'D' || up === 'DRAW') return 'D';
    if (up === 'L' || up === 'LOSS' || up === 'LOSE') return 'L';
  }

  if (match.homeTeamGoals != null && match.awayTeamGoals != null) {
    const pid = String(playerId || '');
    const isHomeFromList = (match.homeTeamUsers || []).some(u => String(u.id) === pid);
    const isAwayFromList = (match.awayTeamUsers || []).some(u => String(u.id) === pid);
    const isHome = isHomeFromList || (!isAwayFromList && String(match.homeTeamId || '') === pid);
    const teamGoals = isHome ? Number(match.homeTeamGoals) : Number(match.awayTeamGoals);
    const oppGoals = isHome ? Number(match.awayTeamGoals) : Number(match.homeTeamGoals);
    if (teamGoals === oppGoals) return 'D';
    return teamGoals > oppGoals ? 'W' : 'L';
  }

  if (match.team1Score != null && match.team2Score != null) {
    const pid = String(playerId || '');
    const isTeam1FromList = (match.team1Players || []).some(p => String(p.id) === pid);
    const isTeam1 = isTeam1FromList || String(match.team1Id || '') === pid;
    const teamGoals = isTeam1 ? Number(match.team1Score) : Number(match.team2Score);
    const oppGoals = isTeam1 ? Number(match.team2Score) : Number(match.team1Score);
    if (teamGoals === oppGoals) return 'D';
    return teamGoals > oppGoals ? 'W' : 'L';
  }

  return null;
}

const strengthDescriptionMap: Record<string, string> = {
  '% Impact': 'Match Impact: 25% or more above the league average.',
  'Wins': 'Wins: 25% or more above the league average.',
  'Captains Performance': 'Captains Performance: Surpassed the average wins of all captains in the league.',
  'Frequent Top Performer': 'Frequent Top Performer: 25% or more MOTM votes than the league average.',
  'Individual Brilliances': "Individual Brilliances: Received the captain's pick for outstanding performance more than 3 times.",
  'Clean Sheet': 'Clean Sheet: Kept at least one clean sheet in matches.',
  'Goals': 'Goals: Scored at least one goal in matches.',
  'Assist': 'Assist: Made at least one assist in matches.',
};

// ---------- COMPONENT ----------
export default function CareerPage(props?: any) {
  const isEmbedded = Boolean(props?.isEmbedded);
  // ...existing code...
  // Make sure data is initialized before leaguesForYear
  const { data: rawData, filters } = useSelector((s: RootState) => s.playerStats);
  const data: PlayerStatsData | undefined = rawData ?? undefined;
  const [careerData, setCareerData] = useState<PlayerStatsData | null>(null);

  // Ensure leaguesForYear is defined for dropdown usage
  const leaguesForYear: LeagueWithMatches[] = useMemo(() => {
    const list: LeagueWithMatches[] = Array.isArray(data?.leagues) && data.leagues.length > 0
      ? (data.leagues as LeagueWithMatches[])
      : (Array.isArray(careerData?.leagues) ? (careerData.leagues as LeagueWithMatches[]) : []);
    if (list.length === 0) return [];

    const validList = list.filter(isLeagueValidForPerformance);

    let filteredList = validList;
    if (filters.year && filters.year !== 'all') {
      const effectiveYear = String(filters.year);
      filteredList = validList.filter((l) => isLeagueInYear(l, effectiveYear));
    }
    return [...filteredList].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
    );
  }, [data?.leagues, careerData?.leagues, filters.year]);
  const { user, token, loading: authLoading } = useAuth();
  const params = useParams();
  const searchParams = useSearchParams();
  const playerId = props?.playerId || (Array.isArray(params?.id) ? params.id[0] : params?.id);
  const authUser = user as (typeof user & { userId?: string | number; user_id?: string | number; _id?: string | number });
  const currentUserId = String(authUser?.id ?? authUser?.userId ?? authUser?.user_id ?? authUser?._id ?? '').trim();
  const routePlayerId = String(playerId || '').trim();
  const authTokenForVisibility = token || getAuthToken() || Cookies.get('token') || '';
  const canViewPersonalSections = Boolean(routePlayerId && currentUserId && routePlayerId.toLowerCase() === currentUserId.toLowerCase());
  const dispatch = useDispatch<AppDispatch>();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  // ...existing code...

  // Get league and year from URL params (passed from player stats page)
  const urlLeagueId = searchParams?.get('leagueId');
  const urlYear = searchParams?.get('year');

  // State for available leagues
  // Use leagues from Redux state if available, fallback to local state
  const leaguesFromRedux = useSelector((state: RootState) => state.playerStats.data?.leagues) as LeagueWithMatches[] | undefined;
  const [availableLeagues, setAvailableLeagues] = useState<LeagueWithMatches[]>([]);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [playerName, setPlayerName] = useState<string>('');
  const [playerPosition, setPlayerPosition] = useState<string>('');
  const [careerDashboardData, setCareerDashboardData] = useState<any>(null);
  const [allCareerDashboardData, setAllCareerDashboardData] = useState<any>(null);
  const [cmsMap, setCmsMap] = useState<Record<string, string>>({});
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    fetch(`${getApiBaseUrl()}/api/static-content?_=${Date.now()}`, {
      cache: 'no-store'
    })
      .then(r => r.json())
      .then(d => {
        if (d?.success) {
          const map: Record<string, string> = {};
          if (Array.isArray(d?.data)) {
            d.data.forEach((it: any) => {
              if (it?.key && it?.content !== undefined) {
                map[it.key] = it.content;
              }
            });
          }
          if (d?.contentMap) {
            Object.entries(d.contentMap).forEach(([k, v]: [string, any]) => {
              if (v && v.content !== undefined) {
                map[k] = v.content;
              }
            });
          }
          setCmsMap(map);
        }
      })
      .catch((err) => {
        console.warn('Static content fetch failed:', err);
      });
  }, []);

  const cmsCareerBanner = cmsMap['player_career_info'] || '';
  const getCms = useCallback((key: string, fallback: string) => {
    if (cmsMap[key]) return cmsMap[key];
    if (key.startsWith('page_player_career_')) {
      const altKey = key.replace('page_player_career_', 'player_career_');
      if (cmsMap[altKey]) return cmsMap[altKey];
    }
    if (key.startsWith('player_career_')) {
      const altKey = key.replace('player_career_', 'page_player_career_');
      if (cmsMap[altKey]) return cmsMap[altKey];
    }
    return fallback;
  }, [cmsMap]);
  const getMetricCmsLabel = useCallback((metricName: string) => {
    const primaryKeyMap: Record<string, string> = {
      'Goals': 'page_player_career_metric_goals',
      'Assists': 'page_player_career_metric_assists',
      'Clean Sheets': 'page_player_career_metric_clean_sheets',
      'Clean Sheet': 'page_player_career_metric_clean_sheets',
      'MOTM Votes': 'page_player_career_metric_motm_votes',
      'Frequent Top Performer': 'page_player_career_metric_motm_votes',
      'Defensive Impact Votes': 'page_player_career_metric_defensive_impact_votes',
      'Individual Brilliances': 'page_player_career_metric_defensive_impact_votes',
      'Game Contribution Index': 'page_player_career_metric_game_contribution_index',
      'Captains Performance': 'page_player_career_metric_captains_performance',
      'Wins': 'page_player_career_metric_wins',
      '% Impact': 'page_player_career_metric_pct_impact',
    };

    const primaryKey = primaryKeyMap[metricName];
    if (primaryKey && cmsMap[primaryKey]) {
      return cmsMap[primaryKey];
    }

    const fallbackKeys: Record<string, string[]> = {
      'Goals': ['page_player_stats_label_goals', 'page_player_career_goals', 'player_career_metric_goals', 'goals'],
      'Assists': ['page_player_stats_label_assists', 'page_player_career_assists', 'player_career_metric_assists', 'assists'],
      'Clean Sheets': ['page_player_stats_label_cleansheet', 'page_player_career_clean_sheets', 'player_career_metric_clean_sheets', 'clean_sheets'],
      'Clean Sheet': ['page_player_stats_label_cleansheet', 'page_player_career_clean_sheets', 'player_career_metric_clean_sheets', 'clean_sheets'],
      'MOTM Votes': ['page_player_stats_label_motm', 'page_player_career_motm_votes', 'player_career_metric_motm_votes', 'motm_votes'],
      'Frequent Top Performer': ['page_player_stats_label_motm', 'page_player_career_motm_votes', 'player_career_metric_motm_votes', 'motm_votes'],
      'Defensive Impact Votes': ['page_player_stats_label_defensive', 'page_player_career_defensive_impact_votes', 'player_career_metric_defensive_impact_votes', 'defensive_impact_votes'],
      'Individual Brilliances': ['page_player_stats_label_defensive', 'page_player_career_defensive_impact_votes', 'player_career_metric_defensive_impact_votes', 'defensive_impact_votes'],
    };

    const fallbacks = fallbackKeys[metricName] || [];
    for (const fk of fallbacks) {
      if (cmsMap[fk]) return cmsMap[fk];
    }

    return getCms(`page_player_career_metric_${metricName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`, metricName);
  }, [cmsMap, getCms]);

  // Initialize filters from URL params on mount
  useEffect(() => {
    if (urlLeagueId) {
      dispatch(setLeagueFilter(urlLeagueId));
    }
    if (urlYear) {
      dispatch(setYearFilter(urlYear));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  // Extract available leagues from Redux state, data, or user leagues
  useEffect(() => {
    let userLeaguesFromStorage: any[] = [];
    try {
      if (typeof window !== 'undefined') {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const u = JSON.parse(userStr);
          userLeaguesFromStorage = [
            ...(u.leagues || []),
            ...(u.adminLeagues || u.administeredLeagues || u.admin_leagues || [])
          ];
        }
      }
    } catch { }

    const rawList = [
      ...(leaguesFromRedux || []),
      ...(data?.leagues || []),
      ...(careerData?.leagues || []),
      ...userLeaguesFromStorage
    ];

    const uniqueMap = new Map();
    rawList.forEach((l) => {
      const id = String(l?.id || (l as any)?._id || '');
      if (id && !uniqueMap.has(id)) {
        uniqueMap.set(id, l);
      }
    });

    const sourceLeagues = Array.from(uniqueMap.values()).filter(isLeagueValidForPerformance);

    const sortedLeagues = [...sourceLeagues].sort((a, b) => {
      const tsA = getLeagueCreatedTimestamp(a);
      const tsB = getLeagueCreatedTimestamp(b);
      if (tsA !== tsB) return tsB - tsA;
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    });

    if (!filters.year || filters.year === 'all') {
      setAvailableLeagues(sortedLeagues);
    } else {
      const yearStr = String(filters.year);
      setAvailableLeagues(sortedLeagues.filter((l) => isLeagueInYear(l, yearStr)));
    }
  }, [leaguesFromRedux, data?.leagues, careerData?.leagues, filters.year]);

  useEffect(() => {
    if (!filters.leagueId || filters.leagueId === 'all') return;
    if (availableLeagues.length === 0) return;
    const stillVisible = availableLeagues.some((l) => sameId(l.id, filters.leagueId));
    if (!stillVisible) dispatch(setLeagueFilter('all'));
  }, [availableLeagues, filters.leagueId, dispatch]);

  const averageLeagues = useMemo(() => {
    const source = leaguesFromRedux && leaguesFromRedux.length > 0
      ? leaguesFromRedux
      : ((data?.leagues || []) as LeagueWithMatches[]);
    return source.filter((league) =>
      String(league?.id || '').trim() !== '' &&
      Array.isArray(league.matches) &&
      league.matches.length > 0
    );
  }, [leaguesFromRedux, data?.leagues]);

  const allAverageLeagues = useMemo(() => {
    const source = Array.isArray(careerData?.leagues) && careerData.leagues.length > 0
      ? (careerData.leagues as LeagueWithMatches[])
      : averageLeagues;
    return source.filter((league) =>
      String(league?.id || '').trim() !== '' &&
      Array.isArray(league.matches) &&
      league.matches.length > 0
    );
  }, [careerData?.leagues, averageLeagues]);

  const allAverageTargetLeagueIds = useMemo(() => {
    return Array.from(
      new Set(allAverageLeagues.map((league) => String(league.id || '').trim()).filter(Boolean))
    );
  }, [allAverageLeagues]);

  const currentAverageTargetLeagueIds = useMemo(() => {
    const selectedLeagueId =
      filters.leagueId && filters.leagueId !== 'all'
        ? String(filters.leagueId).trim()
        : '';

    if (selectedLeagueId) return [selectedLeagueId];
    return allAverageTargetLeagueIds;
  }, [filters.leagueId, allAverageTargetLeagueIds]);

  const averageFetchLeagueIds = useMemo(() => {
    return Array.from(
      new Set([...allAverageTargetLeagueIds, ...currentAverageTargetLeagueIds])
    );
  }, [allAverageTargetLeagueIds, currentAverageTargetLeagueIds]);

  const loading = !data;

  useEffect(() => {
    if (!playerId || authLoading) return;
    dispatch(fetchPlayerStats({ playerId, leagueId: filters.leagueId, year: filters.year }));
  }, [playerId, dispatch, filters.leagueId, filters.year, authLoading, refreshNonce]);

  // Reset careerData when playerId changes to force a fresh fetch
  useEffect(() => {
    setCareerData(null);
  }, [playerId]);

  // Sync careerData with redux stats data when no filter is active
  useEffect(() => {
    if (filters.leagueId === 'all' && filters.year === 'all' && data) {
      setCareerData(data);
    }
  }, [data, filters.leagueId, filters.year]);

  useEffect(() => {
    if (!playerId || authLoading) {
      if (!playerId) setCareerData(null);
      return;
    }

    // Skip separate API request if no filter is active, as data already has all stats
    if (filters.leagueId === 'all' && filters.year === 'all') {
      return;
    }

    // Skip separate API request if careerData is already populated
    if (careerData) {
      return;
    }

    let cancelled = false;
    playerAPI
      .getPlayerStats(String(playerId), 'all', 'all')
      .then((res) => {
        if (cancelled) return;
        setCareerData(res.success && res.data ? (res.data as PlayerStatsData) : null);
      })
      .catch(() => {
        if (!cancelled) setCareerData(null);
      });

    return () => {
      cancelled = true;
    };
  }, [playerId, authLoading, token, refreshNonce, filters.leagueId, filters.year, careerData]);

  useEffect(() => {
    if (!playerId) return;

    const triggerRefresh = () => {
      setCareerData(null);
      setRefreshNonce((prev) => prev + 1);
    };

    window.addEventListener('match-created', triggerRefresh as EventListener);
    window.addEventListener('match-updated', triggerRefresh as EventListener);
    window.addEventListener('match-stats-updated', triggerRefresh as EventListener);
    window.addEventListener('cache-cleared', triggerRefresh as EventListener);
    window.addEventListener('data-mutated', triggerRefresh as EventListener);

    return () => {
      window.removeEventListener('match-created', triggerRefresh as EventListener);
      window.removeEventListener('match-updated', triggerRefresh as EventListener);
      window.removeEventListener('match-stats-updated', triggerRefresh as EventListener);
      window.removeEventListener('cache-cleared', triggerRefresh as EventListener);
      window.removeEventListener('data-mutated', triggerRefresh as EventListener);
    };
  }, [playerId]);

  const matches: LeagueMatch[] = useMemo(() => {
    const d: PlayerStatsData | undefined = data;
    return (d?.leagues || [])
      .flatMap((l: LeagueWithMatches) => (l.matches || []).map((m) => ({ ...m, leagueId: l.id } as LeagueMatch)))
      .sort((a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf());
  }, [data]);

  const allLeagueMatches: LeagueMatch[] = useMemo(() => {
    const canUseVisibleDataAsAll =
      (!filters.leagueId || filters.leagueId === 'all') &&
      (!filters.year || filters.year === 'all');
    const source = careerData || (canUseVisibleDataAsAll ? data : null);
    const timelineMatches = (source as { careerTimelineMatches?: LeagueMatch[] } | null)?.careerTimelineMatches;
    if (Array.isArray(timelineMatches) && timelineMatches.length > 0) {
      return [...timelineMatches].sort((a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf());
    }
    return (source?.leagues || [])
      .flatMap((l: LeagueWithMatches) => (l.matches || []).map((m) => ({ ...m, leagueId: l.id } as LeagueMatch)))
      .sort((a, b) => dayjs(a.date).valueOf() - dayjs(b.date).valueOf());
  }, [careerData, data, filters.leagueId, filters.year]);

  // Match-scoped season data is used only as a fallback when season API is unavailable.
  const playerSeasonIdsForSelectedLeague = useMemo(() => {
    const selectedLeagueId = filters.leagueId;
    if (!selectedLeagueId || selectedLeagueId === 'all') return [] as string[];

    const ids = new Set<string>();
    for (const match of matches) {
      if (!sameId(match.leagueId, selectedLeagueId)) continue;
      const sid = typeof match.seasonId === 'string' ? match.seasonId.trim() : '';
      if (sid) ids.add(sid);
    }
    return Array.from(ids);
  }, [matches, filters.leagueId]);

  // If we only have season IDs, derive stable season numbers from chronology.
  const playerSeasonIdFallbackForSelectedLeague = useMemo<SeasonInfo[]>(() => {
    const selectedLeagueId = filters.leagueId;
    if (!selectedLeagueId || selectedLeagueId === 'all') return [];
    if (playerSeasonIdsForSelectedLeague.length === 0) return [];

    const firstMatchTsBySeasonId = new Map<string, number>();
    for (const match of matches) {
      if (!sameId(match.leagueId, selectedLeagueId)) continue;
      const sid = typeof match.seasonId === 'string' ? match.seasonId.trim() : '';
      if (!sid) continue;
      const ts = dayjs(match.date).valueOf();
      const safeTs = Number.isFinite(ts) ? ts : Number.MAX_SAFE_INTEGER;
      const prev = firstMatchTsBySeasonId.get(sid);
      if (prev === undefined || safeTs < prev) firstMatchTsBySeasonId.set(sid, safeTs);
    }

    const orderedSeasonIds = [...playerSeasonIdsForSelectedLeague].sort((a, b) => {
      const ta = firstMatchTsBySeasonId.get(a) ?? Number.MAX_SAFE_INTEGER;
      const tb = firstMatchTsBySeasonId.get(b) ?? Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return a.localeCompare(b);
    });

    return orderedSeasonIds.map((sid, index) => ({
      id: sid,
      name: `Season ${index + 1}`,
      seasonNumber: index + 1,
      isActive: index === orderedSeasonIds.length - 1,
    }));
  }, [filters.leagueId, matches, playerSeasonIdsForSelectedLeague]);

  const playerSeasonYearFallbackForSelectedLeague = useMemo<SeasonInfo[]>(() => {
    const selectedLeagueId = filters.leagueId;
    if (!selectedLeagueId || selectedLeagueId === 'all') return [];
    const years = new Set<number>();
    for (const match of matches) {
      if (!sameId(match.leagueId, selectedLeagueId)) continue;
      const y = dayjs(match.date).year();
      if (Number.isFinite(y)) years.add(y);
    }
    return Array.from(years)
      .sort((a, b) => b - a)
      .map((year) => ({
        id: `year-${year}`,
        name: `Season ${year}`,
        seasonNumber: year,
        isActive: year === dayjs().year(),
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
      }));
  }, [filters.leagueId, matches]);

  // ---------- State for seasons filter ----------
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [availableSeasons, setAvailableSeasons] = useState<SeasonInfo[]>([]);

  // Fetch career dashboard calculation data from backend API
  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    playerAPI
      .getCareerDashboard(String(playerId), filters.leagueId, filters.year, seasonFilter)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data) {
          setCareerDashboardData(res.data);
        }
      })
      .catch(() => { });

    if (filters.leagueId && filters.leagueId !== 'all') {
      playerAPI
        .getCareerDashboard(String(playerId), 'all', filters.year, 'all')
        .then((res) => {
          if (cancelled) return;
          if (res.success && res.data) {
            setAllCareerDashboardData(res.data);
          }
        })
        .catch(() => { });
    } else {
      setAllCareerDashboardData(null);
    }

    return () => {
      cancelled = true;
    };
  }, [playerId, filters.leagueId, filters.year, seasonFilter, refreshNonce]);
  const [seasonsLoading, setSeasonsLoading] = useState(false);
  const yearFilterButtonRef = useRef<HTMLButtonElement | null>(null);
  const leagueFilterButtonRef = useRef<HTMLButtonElement | null>(null);
  const seasonFilterButtonRef = useRef<HTMLButtonElement | null>(null);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);

  // --- Search Bar State (similar to stats page) ---
  const [search, setSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showTeammatePanel, setShowTeammatePanel] = useState(false);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [teammates, setTeammates] = useState<any[]>([]);
  const [teammatesLoading, setTeammatesLoading] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const lastFetchKeyRef = useRef<string>('');
  const router = useRouter();

  const normalizePlayer = useCallback((p: any): any => ({
    id: p.id || p._id || p.userId || '',
    firstName: p.firstName ?? p.fname,
    lastName: p.lastName ?? p.lname,
    name: p.name ?? `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim(),
    avatar: resolveProfileImageUrl(p.avatar ?? p.profilePicture ?? p.avatarUrl ?? p.image) ?? undefined,
    position: p.position ?? p.positionType,
  }), []);

  const fetchTeammates = useCallback(async () => {
    if (!token) return;
    if (!playerId) return;
    const effectiveLeagueId = filters.leagueId || 'all';
    const effectiveYear = filters.year || 'all';
    const effectiveSeason = seasonFilter || 'all';
    const leaguesFingerprint =
      effectiveLeagueId === 'all'
        ? (leaguesForYear || [])
          .map((l) => String(l.id))
          .sort()
          .join(',')
        : effectiveLeagueId;

    const fetchKey = `${playerId}_${effectiveLeagueId}_${effectiveYear}_${effectiveSeason}_${leaguesFingerprint}`;
    if (fetchKey === lastFetchKeyRef.current && teammates.length && searchTriggered) {
      setShowTeammatePanel(true);
      return;
    }

    if (fetchAbortRef.current) fetchAbortRef.current.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setTeammatesLoading(true);
    setSearchTriggered(true);

    try {
      const fetchLeaguePlayers = async (targetLeagueId: string): Promise<any[]> => {
        const params = new URLSearchParams();
        params.set('leagueId', String(targetLeagueId));
        if (effectiveSeason && effectiveSeason !== 'all') {
          params.set('seasonId', String(effectiveSeason));
        }
        params.set('_t', String(Date.now()));
        const url = `${process.env.NEXT_PUBLIC_API_URL}/players/by-league?${params.toString()}`;
        const res = await fetch(url, {
          credentials: 'include',
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: 'no-store'
        });
        if (!res.ok) return [];
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) return [];
        const json: any = await res.json();
        if (Array.isArray(json)) return json;
        if (json?.data && Array.isArray(json.data)) return json.data;
        if (json?.players && Array.isArray(json.players)) return json.players;
        return [];
      };

      const allPlayers = new Map<string, any>();
      if (effectiveLeagueId === 'all') {
        for (const league of leaguesForYear || []) {
          try {
            const leaguePlayers = await fetchLeaguePlayers(String(league.id));
            leaguePlayers.forEach((player) => {
              const id = String(player.id || player._id || player.userId || '').trim();
              if (id && !allPlayers.has(id)) allPlayers.set(id, player);
            });
          } catch (err) {
            console.log(`Failed to fetch players for league ${league.id}`, err);
          }
        }
      } else {
        const leaguePlayers = await fetchLeaguePlayers(String(effectiveLeagueId));
        leaguePlayers.forEach((player) => {
          const id = String(player.id || player._id || player.userId || '').trim();
          if (id && !allPlayers.has(id)) allPlayers.set(id, player);
        });
      }

      const mapped = Array.from(allPlayers.values())
        .map(normalizePlayer)
        .filter((p: any) => p.id && !sameId(p.id, playerId));

      setTeammates(mapped);
      lastFetchKeyRef.current = fetchKey;
    } catch (error: unknown) {
      if (error instanceof Error && error.name !== 'AbortError') {
        setTeammates([]);
      }
    } finally {
      setTeammatesLoading(false);
    }
  }, [token, playerId, filters.leagueId, filters.year, seasonFilter, teammates.length, searchTriggered, leaguesForYear, normalizePlayer]);

  // Close panel on outside click / ESC
  useEffect(() => {
    if (!showTeammatePanel) return;
    const handleClick = (e: MouseEvent) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setShowTeammatePanel(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowTeammatePanel(false);
    };
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [showTeammatePanel]);

  // Reset teammate search cache whenever scope filters change.
  useEffect(() => {
    setSearch('');
    setSearchTerm('');
    setSearchTriggered(false);
    setTeammates([]);
    lastFetchKeyRef.current = '';
  }, [filters.leagueId, filters.year, seasonFilter]);

  const filteredTeammates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = q
      ? teammates.filter(p => {
        const fullname = (p.name || `${p.firstName ?? ''} ${p.lastName ?? ''}`).toLowerCase();
        return fullname.includes(q) || (p.position && p.position.toLowerCase().includes(q));
      })
      : teammates;
    return [...list].sort((a, b) => {
      const nameA = (a.name || `${a.firstName ?? ''} ${a.lastName ?? ''}`.trim()).toLowerCase();
      const nameB = (b.name || `${b.firstName ?? ''} ${b.lastName ?? ''}`.trim()).toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [searchTerm, teammates]);

  // Fetch seasons when a league is selected
  useEffect(() => {
    if (!filters.leagueId || filters.leagueId === 'all') {
      setAvailableSeasons([]);
      setSeasonFilter('all');
      return;
    }
    let cancelled = false;
    setSeasonsLoading(true);
    const authToken = token || getAuthToken() || Cookies.get('token') || '';
    const apiUrl = API_BASE_URL;
    const timestamp = Date.now();
    const endpoints = [
      `${apiUrl}/leagues/${filters.leagueId}/seasons?_t=${timestamp}`,
      `${apiUrl}/api/leagues/${filters.leagueId}/seasons?_t=${timestamp}`,
    ];

    (async () => {
      try {
        let response: Response | null = null;
        const baseHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (authToken) baseHeaders.Authorization = `Bearer ${authToken}`;
        for (const endpoint of endpoints) {
          try {
            const res = await fetch(endpoint, {
              headers: baseHeaders,
              credentials: 'include',
              cache: 'no-store',
            });
            if (res.ok) {
              response = res;
              break;
            }
          } catch {
            // Try next endpoint.
          }
        }
        if (!response) throw new Error('seasons_fetch_failed');

        const payload: unknown = await response.json().catch(() => ({}));
        const payloadRecord = (!Array.isArray(payload) && payload && typeof payload === 'object')
          ? payload as { seasons?: unknown; data?: unknown }
          : null;
        const rawList = Array.isArray(payload)
          ? payload
          : Array.isArray(payloadRecord?.seasons)
            ? payloadRecord.seasons
            : Array.isArray(payloadRecord?.data)
              ? payloadRecord.data
              : [];
        const normalized = rawList
          .map((season) => normalizeSeasonInfo(season))
          .filter((season): season is SeasonInfo => Boolean(season));
        const dedupedById = Array.from(new Map(normalized.map((season) => [String(season.id), season])).values());
        const sorted = sortSeasonsLatestFirst(dedupedById);
        const visibleSeasons = sorted.filter((season) => !isSeasonExplicitlyDeclined(season));
        const activeVisibleSeason = visibleSeasons.find((season) => isSeasonActiveLike(season));
        const defaultSeason = activeVisibleSeason || visibleSeasons[0] || sorted[0];
        let finalSeasons = sorted;
        if (finalSeasons.length === 0 && playerSeasonIdFallbackForSelectedLeague.length > 0) {
          finalSeasons = playerSeasonIdFallbackForSelectedLeague;
        }
        if (finalSeasons.length === 0 && playerSeasonYearFallbackForSelectedLeague.length > 0) {
          finalSeasons = playerSeasonYearFallbackForSelectedLeague;
        }
        const resolvedDefaultSeasonId = finalSeasons.length === 0
          ? 'all'
          : (defaultSeason && finalSeasons.some((season) => sameId(season.id, defaultSeason.id))
            ? defaultSeason.id
            : finalSeasons[0].id);

        if (cancelled) return;
        setAvailableSeasons(finalSeasons);
        setSeasonFilter((prev) => {
          const storedSeasonId = typeof window !== 'undefined' ? (localStorage.getItem('preferredSeasonId_' + filters.leagueId) || localStorage.getItem('preferredSeasonId')) : null;
          const preferredSeasonObj = storedSeasonId ? finalSeasons.find((s) => sameId(s.id, storedSeasonId)) : null;
          if (preferredSeasonObj) return preferredSeasonObj.id;
          if (prev !== 'all' && finalSeasons.some((s) => sameId(s.id, prev))) return prev;
          return resolvedDefaultSeasonId;
        });
        setSeasonsLoading(false);
      } catch (error) {
        if (cancelled) return;
        console.warn('[CareerSeason] Falling back to match-derived seasons:', error);
        if (playerSeasonIdFallbackForSelectedLeague.length > 0) {
          setAvailableSeasons(playerSeasonIdFallbackForSelectedLeague);
          setSeasonFilter((prev) => {
            if (prev !== 'all' && playerSeasonIdFallbackForSelectedLeague.some((s) => sameId(s.id, prev))) return prev;
            return playerSeasonIdFallbackForSelectedLeague[0]?.id || 'all';
          });
        } else if (playerSeasonYearFallbackForSelectedLeague.length > 0) {
          setAvailableSeasons(playerSeasonYearFallbackForSelectedLeague);
          setSeasonFilter((prev) => {
            if (prev !== 'all' && playerSeasonYearFallbackForSelectedLeague.some((s) => sameId(s.id, prev))) return prev;
            return playerSeasonYearFallbackForSelectedLeague[0]?.id || 'all';
          });
        } else {
          setAvailableSeasons([]);
          setSeasonFilter('all');
        }
        setSeasonsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [filters.leagueId, token, playerSeasonIdFallbackForSelectedLeague, playerSeasonYearFallbackForSelectedLeague]);

  const filterMatchesByYearAndSeason = useCallback((source: LeagueMatch[]): LeagueMatch[] => {
    const byYear = (m: LeagueMatch) => !filters.year || filters.year === 'all' ? true : dayjs(m.date).year().toString() === filters.year;
    const bySeason = (m: LeagueMatch) => {
      if (!seasonFilter || seasonFilter === 'all') return true;
      // Method 1: Match has seasonId directly
      if (m.seasonId) return sameId(m.seasonId, seasonFilter);
      // Method 2: Filter by season date range
      const selectedSeason = availableSeasons.find(s => sameId(s.id, seasonFilter));
      if (selectedSeason?.startDate) {
        const matchDate = dayjs(m.date);
        const start = dayjs(selectedSeason.startDate);
        const end = selectedSeason.endDate ? dayjs(selectedSeason.endDate) : dayjs(); // if no end date, season is still active
        return matchDate.isAfter(start.subtract(1, 'day')) && matchDate.isBefore(end.add(1, 'day'));
      }
      return true;
    };
    return source.filter(m => byYear(m) && bySeason(m));
  }, [filters.year, seasonFilter, availableSeasons]);

  const filterMatchesByYear = useCallback((source: LeagueMatch[]): LeagueMatch[] => {
    if (!filters.year || filters.year === 'all') return source;
    return source.filter((m) => dayjs(m.date).year().toString() === filters.year);
  }, [filters.year]);

  // Matches filtered by selected league, year, and season (for "Current" and "Your Stats")
  const filteredMatches = useMemo(() => {
    const byLeague = (m: LeagueMatch) => !filters.leagueId || filters.leagueId === 'all' ? true : sameId(m.leagueId, filters.leagueId);
    return filterMatchesByYearAndSeason(matches.filter(byLeague));
  }, [matches, filters.leagueId, filterMatchesByYearAndSeason]);

  // All leagues ignores the league-specific season filter; a selected season only belongs to one league.
  const allLeagueFilteredMatches = useMemo(() => {
    return filterMatchesByYear(allLeagueMatches);
  }, [allLeagueMatches, filterMatchesByYear]);

  // ------------- Independent scope filters per chart card -------------
  // "all" ignores only the League filter. "current" follows League/Year/Season filters.
  const [chartLeague, setChartLeague] = useState<CardLeagueScope>('current');
  const [influenceLeague, setInfluenceLeague] = useState<CardLeagueScope>('current');
  const [winLossLeague, setWinLossLeague] = useState<CardLeagueScope>('current');

  // ------------- League averages from backend (for influence radar) -------------
  const [leagueAvgCache, setLeagueAvgCache] = useState<Record<string, LeagueMetricValues>>({});
  const [unfilteredLeagueAvgCache, setUnfilteredLeagueAvgCache] = useState<Record<string, LeagueMetricValues>>({});

  // Fetch league averages for each league the player is in
  useEffect(() => {
    const targetLeagueIds = averageFetchLeagueIds;
    const authToken = token || getAuthToken() || Cookies.get('token') || '';
    if (!authToken || targetLeagueIds.length === 0) return;
    const apiUrl = API_BASE_URL;
    let cancelled = false;

    const fetchAvg = async (leagueId: string, useFilters: boolean) => {
      try {
        const params = new URLSearchParams();
        if (useFilters) {
          if (filters.year && filters.year !== 'all') params.set('year', String(filters.year));
          if (seasonFilter && seasonFilter !== 'all') params.set('seasonId', String(seasonFilter));
        }
        const endpoints = [
          `${apiUrl}/leagues/${leagueId}/player-averages?${params.toString()}`,
          `${apiUrl}/api/leagues/${leagueId}/player-averages?${params.toString()}`,
        ];
        let res: Response | null = null;
        for (const endpoint of endpoints) {
          try {
            const attempt = await fetch(endpoint, {
              headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
              cache: 'no-store',
            });
            if (attempt.ok) {
              res = attempt;
              break;
            }
          } catch {
            // Try next compatible prefix.
          }
        }
        if (!res) return null;
        const data = await res.json();
        if (data.success) {
          return {
            leagueId,
            leagueAvg: resolveLeagueAverageFromPayload(data),
          };
        }
      } catch {
        // Keep page responsive if averages are unavailable.
      }
      return null;
    };

    (async () => {
      await Promise.all(targetLeagueIds.map(async (leagueId) => {
        // Fetch filtered
        const rFiltered = await fetchAvg(leagueId, true);
        if (!cancelled && rFiltered) {
          const lid = rFiltered.leagueId.toLowerCase();
          setLeagueAvgCache((prev) => ({ ...prev, [lid]: rFiltered.leagueAvg || createEmptyLeagueMetrics() }));
        }
        // Fetch unfiltered
        const rUnfiltered = await fetchAvg(leagueId, false);
        if (!cancelled && rUnfiltered) {
          const lid = rUnfiltered.leagueId.toLowerCase();
          setUnfilteredLeagueAvgCache((prev) => ({ ...prev, [lid]: rUnfiltered.leagueAvg || createEmptyLeagueMetrics() }));
        }
      }));
    })();

    return () => { cancelled = true; };
  }, [token, averageFetchLeagueIds, filters.year, seasonFilter]);

  // Compute combined league average when "all" is selected, otherwise use specific league avg
  const currentInfluenceLeagueAvg = useMemo(() => {
    const selectedLeagueId = String(filters.leagueId || '').trim().toLowerCase();

    if (influenceLeague === 'all') {
      const scopedEntries = allAverageTargetLeagueIds
        .map((leagueId) => unfilteredLeagueAvgCache[String(leagueId).trim().toLowerCase()])
        .filter((entry): entry is LeagueMetricValues => Boolean(entry));
      return averageLeagueMetrics(scopedEntries);
    } else {
      // influenceLeague === 'current'
      if (selectedLeagueId && selectedLeagueId !== 'all') {
        return leagueAvgCache[selectedLeagueId] || null;
      }
      const scopedEntries = currentAverageTargetLeagueIds
        .map((leagueId) => leagueAvgCache[String(leagueId).trim().toLowerCase()])
        .filter((entry): entry is LeagueMetricValues => Boolean(entry));
      return averageLeagueMetrics(scopedEntries);
    }
  }, [influenceLeague, filters.leagueId, leagueAvgCache, unfilteredLeagueAvgCache, allAverageTargetLeagueIds, currentAverageTargetLeagueIds]);

  const currentImpactLeagueAvg = useMemo(() => {
    const selectedLeagueId = String(filters.leagueId || '').trim().toLowerCase();
    if (selectedLeagueId && selectedLeagueId !== 'all') {
      return leagueAvgCache[selectedLeagueId] || null;
    }
    const scopedEntries = currentAverageTargetLeagueIds
      .map((leagueId) => leagueAvgCache[String(leagueId).trim().toLowerCase()])
      .filter((entry): entry is LeagueMetricValues => Boolean(entry));
    return averageLeagueMetrics(scopedEntries);
  }, [filters.leagueId, leagueAvgCache, currentAverageTargetLeagueIds]);

  // Locally filtered matches for each card (independent of global Redux league filter)
  const chartMatches = useMemo(() =>
    chartLeague === 'all'
      ? allLeagueFilteredMatches
      : filteredMatches,
    [allLeagueFilteredMatches, filteredMatches, chartLeague]);
  const influenceMatches = useMemo(() => {
    const base = influenceLeague === 'all' ? allLeagueMatches : filteredMatches;
    return base.filter(m => !!m.playerStats);
  }, [allLeagueMatches, filteredMatches, influenceLeague]);

  const winLossMatches = useMemo(() => {
    const base = winLossLeague === 'all' ? allLeagueMatches : filteredMatches;
    return base.filter(m => !!m.playerStats);
  }, [allLeagueMatches, filteredMatches, winLossLeague]);

  const [groupMode, setGroupMode] = useState<'weekly' | 'monthly'>('weekly');
  const [range, setRange] = useState<number[] | null>(null); // [startIdx, endIdx]
  const [activeYear, setActiveYear] = useState<string | null>(null);


  const chartScrollRef = useRef<HTMLDivElement | null>(null);
  const chartCardRef = useRef<HTMLDivElement | null>(null);
  // Recharts keeps its tooltip active until a mouse-leave, which never fires
  // on touch — so a tapped tooltip used to stay stuck on screen (e.g. an old
  // 04-Apr tooltip while the chart showed September). Track whether the
  // tooltip is currently shown and force the chart to remount to drop
  // Recharts' stale active index. A key change is used instead of forcing
  // Tooltip `active={false}`, which would need a second tap to re-open on
  // the next bar; a remount leaves the scroll position untouched because
  // the scroll container itself is not remounted.
  const [chartTooltipNonce, setChartTooltipNonce] = useState(0);
  const chartTooltipActiveRef = useRef(false);
  const dismissChartTooltip = useCallback(() => {
    if (!chartTooltipActiveRef.current) return;
    chartTooltipActiveRef.current = false;
    setChartTooltipNonce((n) => n + 1);
  }, []);

  // Dismiss on tap/click outside the chart card, and on Escape.
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (chartCardRef.current && !chartCardRef.current.contains(e.target as Node)) {
        dismissChartTooltip();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissChartTooltip();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dismissChartTooltip]);

  // A filter/grouping change swaps the underlying data, but Recharts keeps
  // the old active index — that is how a tooltip for 04-Apr survived while
  // the chart showed September. Clear it whenever the chart's scope changes.
  useEffect(() => {
    chartTooltipActiveRef.current = false;
    setChartTooltipNonce((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupMode, chartLeague]);
  // const [chartScrollPercent, setChartScrollPercent] = useState(0);
  const [chartHasHorizontalOverflow, setChartHasHorizontalOverflow] = useState(false);
  const [containerWidth, setContainerWidth] = useState(600);

  const syncChartHorizontalScroll = useCallback(() => {
    const scrollEl = chartScrollRef.current;
    if (!scrollEl) {
      setChartHasHorizontalOverflow(false);
      return;
    }
    const newWidth = scrollEl.clientWidth;
    setContainerWidth((prev) => (prev !== newWidth ? newWidth : prev));
    const maxScrollLeft = Math.max(scrollEl.scrollWidth - newWidth, 0);
    const hasOverflow = maxScrollLeft > 0;
    setChartHasHorizontalOverflow((prev) => (prev !== hasOverflow ? hasOverflow : prev));
  }, []);

  useEffect(() => {
    const scrollEl = chartScrollRef.current;
    if (!scrollEl) return;
    const handleScrollSync = () => {
      // Scrolling away from the tapped bar must not leave its tooltip
      // floating in the middle of the screen.
      dismissChartTooltip();
      const maxScrollLeft = Math.max(scrollEl.scrollWidth - scrollEl.clientWidth, 0);
      const hasOverflow = maxScrollLeft > 0;
      setChartHasHorizontalOverflow((prev) => (prev !== hasOverflow ? hasOverflow : prev));
    };
    syncChartHorizontalScroll();
    scrollEl.addEventListener('scroll', handleScrollSync, { passive: true });
    window.addEventListener('resize', syncChartHorizontalScroll);
    return () => {
      scrollEl.removeEventListener('scroll', handleScrollSync);
      window.removeEventListener('resize', syncChartHorizontalScroll);
    };
  }, [chartMatches.length, groupMode, syncChartHorizontalScroll, dismissChartTooltip]);

  // ------------- AGGREGATION (supports forced modes) -------------
  const { performanceData, groupingType } = useMemo(() => {
    const base = chartMatches.filter(m => !!m.playerStats && calcPoints(m.playerStats) > 0);
    if (!base.length) {
      return {
        performanceData: [] as PerformanceRow[],
        groupingType: 'weekly' as const,
      };
    }

    const buildWeekly = (): PerformanceRow[] => {
      const map = new Map<string, PerformanceRow>();
      base.forEach(m => {
        const matchDate = dayjs(m.date);
        const key = matchDate.format('YYYY-MM-DD');
        if (!map.has(key)) {
          map.set(key, {
            key,
            label: matchDate.format('DD-MMM'), // Adds 'Sat', 'Sun', etc.
            year: matchDate.format('YYYY'),
            matches: 0,
            totalPoints: 0,
            matchPoints: 0,
            achievementPoints: 0,
            achievementNames: [],
            avgPoints: 0,
            cumulativePoints: 0
          });
        }
        const r = map.get(key)!;
        r.matches++;
        r.totalPoints += calcPoints(m.playerStats);
        r.matchPoints += calcMatchPoints(m.playerStats);
        r.achievementPoints += calcAchievementPoints(m.playerStats);
        for (const name of calcAchievementNames(m.playerStats)) {
          if (!r.achievementNames.includes(name)) r.achievementNames.push(name);
        }
      });

      const filled = Array.from(map.values());
      filled.sort((a, b) => a.key.localeCompare(b.key));
      let cumulativeSum = 0;
      filled.forEach(r => {
        r.avgPoints = r.matches ? +(r.totalPoints / r.matches).toFixed(2) : 0;
        cumulativeSum += r.totalPoints;
        r.cumulativePoints = cumulativeSum;
      });
      return filled;
    };

    const buildMonthly = (): PerformanceRow[] => {
      const map = new Map<string, PerformanceRow>();
      base.forEach(m => {
        const monthStart = dayjs(m.date).startOf('month');
        const key = monthStart.format('YYYY-MM');
        if (!map.has(key)) {
          map.set(key, {
            key,
            label: monthStart.format('MMM'),
            year: monthStart.format('YYYY'),
            matches: 0,
            totalPoints: 0,
            matchPoints: 0,
            achievementPoints: 0,
            achievementNames: [],
            avgPoints: 0,
            cumulativePoints: 0
          });
        }
        const r = map.get(key)!;
        r.matches++;
        r.totalPoints += calcPoints(m.playerStats);
        r.matchPoints += calcMatchPoints(m.playerStats);
        r.achievementPoints += calcAchievementPoints(m.playerStats);
        for (const name of calcAchievementNames(m.playerStats)) {
          if (!r.achievementNames.includes(name)) r.achievementNames.push(name);
        }
      });

      const filled = Array.from(map.values());

      // Sort and calculate averages and cumulative
      filled.sort((a, b) => a.key.localeCompare(b.key));
      let cumulativeSum = 0;
      filled.forEach(r => {
        r.avgPoints = r.matches ? +(r.totalPoints / r.matches).toFixed(2) : 0;
        cumulativeSum += r.totalPoints;
        r.cumulativePoints = cumulativeSum;
      });
      return filled;
    };

    if (groupMode === 'weekly') {
      return {
        performanceData: buildWeekly(),
        groupingType: 'weekly' as const,
      };
    } else {
      return {
        performanceData: buildMonthly(),
        groupingType: 'monthly' as const,
      };
    }
  }, [chartMatches, groupMode]);

  // ------------- RANGE FILTER -------------
  const chartData = useMemo(() => {
    if (!performanceData.length) return [];
    if (!range) return performanceData;
    const [s, e] = range;
    return performanceData.slice(s, e + 1);
  }, [performanceData, range]);

  // Synchronized domains for sticky Y-axes
  const maxTotalPoints = useMemo(() => {
    const activeData = chartData.length > 0 ? chartData : performanceData;
    if (!activeData.length) return 100;
    const max = Math.max(...activeData.map(d => toStatNumber(d.totalPoints)), 0);
    return max > 0 ? Math.ceil(max * 1.05) : 100;
  }, [chartData, performanceData]);

  const { max: maxCumulativePoints, ticks: cumulativeTicks } = useMemo(() => {
    const activeData = chartData.length > 0 ? chartData : performanceData;
    if (!activeData.length) return getNiceCumulativeScale(0);
    const max = Math.max(...activeData.map(d => toStatNumber(d.cumulativePoints)), 0);
    return getNiceCumulativeScale(max);
  }, [chartData, performanceData]);

  const careerTotalXp = useMemo(() => {
    return toStatNumber(careerData?.player?.rating ?? data?.player?.rating ?? 0);
  }, [careerData?.player?.rating, data?.player?.rating]);

  // Reset range if data length changes
  useEffect(() => {
    setRange(null);
  }, [groupingType, chartMatches.length]);

  const renderXAxisTick = useCallback(
    ({ x, y, payload, index, width: axisWidth }: { x: number; y: number; payload: { value: string | number }; index: number; width?: number }) => {
      const activeData = chartData.length > 0 ? chartData : performanceData;
      const currentItem = activeData[index];
      if (!currentItem) return <g></g>;

      const currentYear = currentItem.year;
      const isHighlighted = currentYear === activeYear;

      let yearStartIndex = index;
      while (yearStartIndex > 0 && activeData[yearStartIndex - 1].year === currentYear) {
        yearStartIndex--;
      }
      let yearEndIndex = index;
      while (yearEndIndex < activeData.length - 1 && activeData[yearEndIndex + 1].year === currentYear) {
        yearEndIndex++;
      }
      const isYearCenter = index === Math.floor((yearStartIndex + yearEndIndex) / 2);

      const count = activeData.length;
      const widthVal = axisWidth || 800;
      const step = count > 1 ? widthVal / count : widthVal;
      const halfStep = step / 2;

      const drawLeftVertical = index === yearStartIndex;
      const drawRightVertical = index === yearEndIndex;

      const lineLeft = drawLeftVertical ? -halfStep + 3 : -halfStep;
      const lineRight = drawRightVertical ? halfStep - 3 : halfStep;

      const lineY = 45;
      const tickHeight = 6;

      return (
        <g transform={`translate(${x},${y})`}>
          <text
            x={0}
            y={0}
            dx={-5}
            dy={5}
            textAnchor="end"
            fill={isHighlighted ? themeColors.primary : themeColors.textDim}
            fontSize={10}
            fontWeight={isHighlighted ? 'bold' : 'normal'}
            transform="rotate(-90)"
          >
            {payload.value}
          </text>

          {/* Bracket lines for year grouping */}
          <line
            x1={lineLeft}
            y1={lineY}
            x2={lineRight}
            y2={lineY}
            stroke={isHighlighted ? themeColors.primary : 'rgba(255, 255, 255, 0.35)'}
            strokeWidth={isHighlighted ? 2 : 1}
          />
          {drawLeftVertical && (
            <line
              x1={lineLeft}
              y1={lineY}
              x2={lineLeft}
              y2={lineY - tickHeight}
              stroke={isHighlighted ? themeColors.primary : 'rgba(255, 255, 255, 0.35)'}
              strokeWidth={isHighlighted ? 2 : 1}
            />
          )}
          {drawRightVertical && (
            <line
              x1={lineRight}
              y1={lineY}
              x2={lineRight}
              y2={lineY - tickHeight}
              stroke={isHighlighted ? themeColors.primary : 'rgba(255, 255, 255, 0.35)'}
              strokeWidth={isHighlighted ? 2 : 1}
            />
          )}

          {isYearCenter && (
            <text
              x={0}
              y={lineY + 15}
              textAnchor="middle"
              fill={isHighlighted ? themeColors.primary : themeColors.textDim}
              fontSize={isHighlighted ? 12 : 11}
              fontWeight="bold"
            >
              {currentYear}
            </text>
          )}
        </g>
      );
    },
    [chartData, performanceData, activeYear]
  );

  const influence: InfluenceEntry[] = useMemo(() => {
    // accumulate raw totals
    const total: Record<string, number> = {
      Goals: 0,
      Assists: 0,
      'Clean Sheets': 0,
      Impact: 0,
      Defence: 0,
      'Free Kicks': 0,
      Penalties: 0,
      'MOTM Votes': 0
    };
    influenceMatches.forEach(m => {
      const ps = m.playerStats || {};
      total.Goals += toStatNumber(ps.goals);
      total.Assists += toStatNumber(ps.assists);
      total['Clean Sheets'] += toStatNumber(ps.cleanSheets);
      total.Impact += toStatNumber(ps.impact);
      total.Defence += toStatNumber(ps.defence);
      total['Free Kicks'] += toStatNumber(ps.freeKicks);
      total.Penalties += toStatNumber(ps.penalties);
      total['MOTM Votes'] += toStatNumber(ps.motmVotes);
    });
    // convert to weighted contribution consistent with calcPoints()
    const weight: Record<string, number> = {
      Goals: 4,
      Assists: 3,
      'Clean Sheets': 3,
      Impact: 1,
      Defence: 1,
      'Free Kicks': 2,
      Penalties: 2,
      'MOTM Votes': 2
    };
    const contribution: Record<string, number> = {};
    Object.keys(total).forEach(k => { contribution[k] = total[k] * (weight[k] || 1); });
    const maxVal = Math.max(...Object.values(contribution), 1);
    return Object.entries(contribution).map(([metric, value]) => ({
      metric,
      value,
      scaled: Math.round((value / maxVal) * 100)
    }));
  }, [influenceMatches]);

  // Compute top strengths as the most effective ways points are earned
  // We map player match stats into contribution buckets, then rank by scaled value
  const strengths: StrengthEntry[] = useMemo(
    () => [...influence]
      .filter(i => i.scaled > 0)
      .sort((a, b) => b.scaled - a.scaled)
      .slice(0, 3),
    [influence]
  );

  // Decide comparison visibility: if user not in top 25% for any metric, adjust to top 50%.
  // If still not outperforming, hide comparison column entirely.
  const strengthComparison = useMemo(() => {
    // crude percentile using scaled vs 100; treat scaled>=75 as top 25%; >=50 as top 50%
    const top25 = strengths.some(s => s.scaled >= 75);
    const top50 = strengths.some(s => s.scaled >= 50);
    return {
      show: top25 || top50,
      label: top25 ? 'Against Top 25%' : top50 ? 'Against Top 50%' : '',
      threshold: top25 ? 0.75 : top50 ? 0.5 : 0
    };
  }, [strengths]);

  // --- Last 10 vs Previous 10 for Impact section (From Backend API) ---
  const lastPrev10 = useMemo(() => {
    if (careerDashboardData?.lastPrev10) {
      return careerDashboardData.lastPrev10;
    }
    const emptyStats = { n: 0, wins: 0, draws: 0, losses: 0, winRate: 0, impactAvg: 0, motmVotes: 0, ga: 0, goals: 0, assists: 0, cleanSheets: 0, matchesWithGoals: 0, matchesWithAssists: 0, matchesWithCleanSheets: 0 };
    return { last: emptyStats, prev: emptyStats };
  }, [careerDashboardData]);

  // Aggregated stats for current filters ("Your Stats") - From Backend API
  const yourStats = useMemo(() => {
    if (careerDashboardData?.yourStats) {
      return careerDashboardData.yourStats;
    }
    return { n: 0, wins: 0, draws: 0, losses: 0, winRate: 0, impactAvg: 0, motmVotes: 0, defence: 0, defensiveImpactVotes: 0, ga: 0, goals: 0, assists: 0, cleanSheets: 0, matchesWithGoals: 0, matchesWithAssists: 0, matchesWithCleanSheets: 0, captainMatchesCount: 0, captainWinsCount: 0, captainWinRate: 0 };
  }, [careerDashboardData]);

  // One consistent comparison model used by IMPACT + Top Strengths - From Backend API
  const leagueComparisonRows = useMemo<LeagueComparisonRow[]>(() => {
    if (careerDashboardData?.leagueComparisonRows) {
      return careerDashboardData.leagueComparisonRows;
    }
    return [];
  }, [careerDashboardData]);

  // Helper to check for attacking positions (strikers & midfielders)
  const isAttackingPlayer = useCallback((position: string): boolean => {
    const pos = String(position || '').toLowerCase();
    return (
      pos.includes('striker') ||
      pos.includes('midfield') ||
      pos.includes('forward') ||
      pos.includes('winger') ||
      pos.includes('attacker')
    );
  }, []);

  // --- Focus Area suggestion - From Backend API ---
  const focusSuggestion = useMemo(() => {
    if (careerDashboardData?.focusSuggestion) {
      return careerDashboardData.focusSuggestion;
    }
    return 'Play a few more games to unlock a personalized focus area.';
  }, [careerDashboardData]);

  // Player's maximum statistics in a single match - From Backend API
  const playerMaxSingleMatchStats = useMemo(() => {
    if (careerDashboardData?.playerMaxSingleMatchStats) {
      return careerDashboardData.playerMaxSingleMatchStats;
    }
    return { goals: 0, assists: 0, motmVotes: 0 };
  }, [careerDashboardData]);

  const topStrengthRows = useMemo<LeagueComparisonRow[]>(() => {
    if (careerDashboardData?.topStrengths?.rows) {
      return careerDashboardData.topStrengths.rows;
    }
    return [];
  }, [careerDashboardData]);

  const topStrengthNote = useMemo(() => {
    if (careerDashboardData?.topStrengths?.note) {
      return careerDashboardData.topStrengths.note;
    }
    return '';
  }, [careerDashboardData]);

  const strongestNarrative = useMemo(() => {
    if (careerDashboardData?.topStrengths?.narrative !== undefined) {
      return careerDashboardData.topStrengths.narrative;
    }
    return null;
  }, [careerDashboardData]);

  // Attempt to extract a name from the stats slice
  const playerNameFromStats = useMemo(() => {
    return extractPlayerName(data);
  }, [data]);

  // If stats already contain a name, use it
  useEffect(() => {
    if (playerNameFromStats && !playerName) {
      setPlayerName(playerNameFromStats);
    }
  }, [playerNameFromStats, playerName]);

  // Fetch player details (name, position) from backend
  useEffect(() => {
    if (!playerId) return;
    let aborted = false;

    (async () => {
      try {
        const authToken = token || getAuthToken() || Cookies.get('token') || '';
        const res = await fetch(`${API_BASE_URL}/players/${playerId}`, {
          cache: 'no-store',
          headers: { ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) }
        });
        if (!res.ok) {
          console.warn('Player details fetch failed:', res.status, res.statusText);
          return;
        }
        const j = await res.json();
        const fetchedName =
          j?.name ||
          j?.player?.name ||
          j?.data?.name ||
          (j?.player ? `${j.player.firstName ?? ''} ${j.player.lastName ?? ''}`.trim() : '') ||
          '';
        const fetchedPosition =
          j?.position ||
          j?.player?.position ||
          j?.player?.positionType ||
          j?.data?.position ||
          '';

        if (!aborted && fetchedName) setPlayerName(fetchedName);
        if (!aborted && fetchedPosition) setPlayerPosition(fetchedPosition);
      } catch (e) {
        console.warn('Player details fetch error:', e);
      }
    })();

    return () => { aborted = true; };
  }, [playerId, token]);

  // Real Influence data from backend API
  const influenceRadarData = useMemo(() => {
    const activeDashboard = influenceLeague === 'all'
      ? (filters.leagueId === 'all' ? careerDashboardData : (allCareerDashboardData || careerDashboardData))
      : careerDashboardData;
    if (activeDashboard?.influenceRadar && Array.isArray(activeDashboard.influenceRadar) && activeDashboard.influenceRadar.length > 0) {
      return activeDashboard.influenceRadar;
    }
    return DEFAULT_INFLUENCE_RADAR_DATA;
  }, [influenceLeague, careerDashboardData, allCareerDashboardData, filters.leagueId]);

  // Calculate actual win/loss/draw data from backend API
  const actualWinLossData = useMemo(() => {
    const activeDashboard = winLossLeague === 'all'
      ? (filters.leagueId === 'all' ? careerDashboardData : (allCareerDashboardData || careerDashboardData))
      : careerDashboardData;
    const raw = (activeDashboard?.winLossBreakdown && Array.isArray(activeDashboard.winLossBreakdown) && activeDashboard.winLossBreakdown.length > 0)
      ? activeDashboard.winLossBreakdown
      : DEFAULT_WIN_LOSS_DATA;
    return raw.map((entry: any) => ({
      ...entry,
      name: entry.name === 'Win' ? 'Won' : entry.name,
    }));
  }, [winLossLeague, careerDashboardData, allCareerDashboardData, filters.leagueId]);

  // Add synergy types (place near other interfaces)
  interface SynergyPairing {
    name?: string;
    winsTogether: number;
    matchesTogether: number;
    winRate: number;
    playerId?: string;
  }

  interface SynergyRival {
    name?: string;
    lossesAgainst: number;
    matchesAgainst: number;
    lossRate: number;
    playerId?: string;
  }

  // --- Simple Synergy API state ---
  const [synergyLoading, setSynergyLoading] = useState(false);
  const [synergyError, setSynergyError] = useState<string | null>(null);
  const [bestPairing, setBestPairing] = useState<SynergyPairing | null>(null);
  const [toughestRival, setToughestRival] = useState<SynergyRival | null>(null);
  const [participatedMatches, setParticipatedMatches] = useState<number>(0);
  const [, setSelectedSynergyLeagueId] = useState<string | null>(null);

  // --- League Ranking (Goals) ---
  const [leagueRank, setLeagueRank] = useState<number | null>(null);
  useEffect(() => {
    const fetchRank = async () => {
      try {
        if (!filters.leagueId || filters.leagueId === 'all' || !playerId) {
          setLeagueRank(null);
          return;
        }
        const authToken = token || getAuthToken() || Cookies.get('token') || '';
        const url = `${API_BASE_URL}/leaderboard?metric=goals&leagueId=${encodeURIComponent(filters.leagueId)}&_t=${Date.now()}`;
        const res = await fetch(url, {
          headers: { ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
          cache: 'no-store'
        });
        if (!res.ok) { setLeagueRank(null); return; }
        const json = await res.json();
        const players: Array<{ id: string; value?: number }> = json?.players || [];
        const idx = players.findIndex(p => String(p.id) === String(playerId));
        setLeagueRank(idx >= 0 ? idx + 1 : null);
      } catch {
        setLeagueRank(null);
      }
    };
    fetchRank();
  }, [filters.leagueId, playerId, token]);

  // Fetch Simple Synergy (backend: /players/:playerId/simple-synergy)
  useEffect(() => {
    if (!playerId) return;

    // If no matches yet, reset & skip fetch
    if (!matches || matches.length === 0) {
      setSynergyLoading(false);
      setSynergyError(null);
      setBestPairing(null);
      setToughestRival(null);
      setParticipatedMatches(0);
      setSelectedSynergyLeagueId(null);
      return;
    }

    let aborted = false;
    (async () => {
      try {
        setSynergyLoading(true);
        setSynergyError(null);

        const params = new URLSearchParams();
        if (filters.leagueId && filters.leagueId !== 'all') {
          params.set('leagueId', String(filters.leagueId));
        }
        if (filters.year && filters.year !== 'all') {
          params.set('year', String(filters.year));
        }
        if (seasonFilter && seasonFilter !== 'all') {
          params.set('seasonId', String(seasonFilter));
        }
        params.set('_t', String(Date.now()));
        const url = `${API_BASE_URL}/players/${playerId}/simple-synergy?${params.toString()}`;
        const authToken = token || getAuthToken() || Cookies.get('token') || '';
        const res = await fetch(url, {
          headers: { ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
          cache: 'no-store'
        });

        // Gracefully treat 404 / 204 as "no data" (not an error)
        if (res.status === 404 || res.status === 204) {
          if (!aborted) {
            setBestPairing(null);
            setToughestRival(null);
            setParticipatedMatches(0);
            setSelectedSynergyLeagueId(filters.leagueId || null);
          }
          return;
        }

        if (!res.ok) {
          // Real server error -> show error
          throw new Error(`Server error ${res.status}`);
        }

        // Type-safe synergy response models
        interface SimpleSynergySingle {
          leagueId?: string;
          participatedMatches?: number;
          bestPairing?: SynergyPairing | null;
          toughestRival?: SynergyRival | null;
        }
        interface SimpleSynergyMulti {
          leagues: SimpleSynergySingle[];
        }
        // type SimpleSynergyResponse = SimpleSynergySingle | SimpleSynergyMulti;

        const isSimpleSynergySingle = (v: unknown): v is SimpleSynergySingle =>
          typeof v === 'object' &&
          v !== null &&
          !Array.isArray((v as { leagues?: unknown }).leagues);

        const isSimpleSynergyMulti = (v: unknown): v is SimpleSynergyMulti =>
          typeof v === 'object' &&
          v !== null &&
          Array.isArray((v as { leagues?: unknown }).leagues);

        let parsed: unknown = null;
        try {
          parsed = await res.json();
        } catch {
          if (!aborted) {
            setBestPairing(null);
            setToughestRival(null);
            setParticipatedMatches(0);
            setSelectedSynergyLeagueId(filters.leagueId || null);
          }
          return;
        }
        if (aborted) return;

        if (isSimpleSynergySingle(parsed)) {
          setBestPairing(parsed.bestPairing ?? null);
          setToughestRival(parsed.toughestRival ?? null);
          setParticipatedMatches(parsed.participatedMatches || 0);
          setSelectedSynergyLeagueId(parsed.leagueId || filters.leagueId || null);
          return;
        }

        if (isSimpleSynergyMulti(parsed)) {
          const leagues = parsed.leagues.filter(l => l && typeof l === 'object');
          let chosen = leagues
            .filter(l => (l.participatedMatches || 0) > 0)
            .sort((a, b) => (b.participatedMatches || 0) - (a.participatedMatches || 0))[0];
          if (!chosen && leagues.length) chosen = leagues[0];

          if (chosen) {
            setBestPairing(chosen.bestPairing ?? null);
            setToughestRival(chosen.toughestRival ?? null);
            setParticipatedMatches(chosen.participatedMatches || 0);
            setSelectedSynergyLeagueId(chosen.leagueId || null);
          } else {
            setBestPairing(null);
            setToughestRival(null);
            setParticipatedMatches(0);
            setSelectedSynergyLeagueId(null);
          }
          return;
        }

        // Unexpected shape
        setBestPairing(null);
        setToughestRival(null);
        setParticipatedMatches(0);
        setSelectedSynergyLeagueId(filters.leagueId || null);
      } catch (err: unknown) {
        if (!aborted) {
          const message = err instanceof Error ? err.message : 'Failed to load synergy';
          console.warn('Synergy fetch error:', err);
          setSynergyError(message);
          setBestPairing(null);
          setToughestRival(null);
          setParticipatedMatches(0);
          setSelectedSynergyLeagueId(null);
        }
      } finally {
        if (!aborted) setSynergyLoading(false);
      }
    })();

    return () => { aborted = true; };
  }, [playerId, matches, filters.leagueId, filters.year, seasonFilter, token, refreshNonce]);

  // Dynamic years: keep previous years from data and always include current/latest year
  const availableYears = useMemo(() => {
    const years = new Set<string>([dayjs().year().toString()]);
    const addYear = (value: unknown) => {
      const numeric = Number(value);
      if (Number.isFinite(numeric) && numeric >= 1900 && numeric <= 3000) {
        years.add(String(Math.trunc(numeric)));
      }
    };
    (data?.allYears || data?.years || []).forEach(addYear);
    (careerData?.allYears || careerData?.years || []).forEach(addYear);

    const sourceLeagues = ((data?.leagues || careerData?.leagues || []) as LeagueWithMatches[]).filter(isLeagueValidForPerformance);
    sourceLeagues.forEach((l) => {
      getLeagueYears(l).forEach((y) => years.add(y));
    });

    allLeagueMatches.forEach((m) => {
      if (m?.date) {
        const y = dayjs(m.date).year();
        if (Number.isFinite(y)) years.add(String(y));
      }
    });
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [careerData?.allYears, careerData?.years, data?.allYears, data?.years, data?.leagues, careerData?.leagues, allLeagueMatches]);

  useEffect(() => {
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/status?refresh=1&_t=${Date.now()}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((d) => {
        if (d?.success && d?.user && typeof window !== 'undefined') {
          const existingUserStr = localStorage.getItem('user');
          const existingUser = existingUserStr ? JSON.parse(existingUserStr) : {};
          const adminArr = d.user.adminLeagues || d.user.administeredLeagues || [];
          localStorage.setItem('user', JSON.stringify({
            ...existingUser,
            ...d.user,
            adminLeagues: adminArr,
            administeredLeagues: adminArr,
          }));
        }
      })
      .catch(() => { });
  }, [token]);

  useEffect(() => {
    if (loading) return;
    if (!filters.year || filters.year === 'all') return;
    if (!availableYears.includes(filters.year)) {
      dispatch(setYearFilter('all'));
    }
  }, [loading, filters.year, availableYears, dispatch]);

  // Get selected league name for display
  const selectedLeagueName = useMemo(() => {
    if (!filters.leagueId || filters.leagueId === 'all') return null;
    const league = availableLeagues.find(l => sameId(l.id, filters.leagueId));
    if (!league) return `League ${filters.leagueId}`;
    const name = (league as LeagueWithMatches & { name?: string })?.name || `League ${filters.leagueId}`;
    return name;
  }, [filters.leagueId, availableLeagues]);

  // Preferred league from localStorage (persisted across pages)
  const [preferredLeagueId, setPreferredLeagueId] = useState<string | null>(null);
  const preferredAppliedRef = useRef(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPreferredLeagueId(getPreferredLeagueId());
    }
  }, []);
  // If no league is passed in URL, auto-select preferredLeagueId on this page
  useEffect(() => {
    if (preferredAppliedRef.current) return;
    if (urlLeagueId) return;
    if (!preferredLeagueId) return;
    const existsInAvailable = availableLeagues.some((l) => sameId(l.id, preferredLeagueId));
    if (!existsInAvailable) return;
    if (!sameId(filters.leagueId, preferredLeagueId)) {
      dispatch(setLeagueFilter(preferredLeagueId));
    }
    preferredAppliedRef.current = true;
  }, [urlLeagueId, preferredLeagueId, filters.leagueId, availableLeagues, dispatch]);

  useEffect(() => {
    if (typeof window !== 'undefined' && seasonFilter && seasonFilter !== 'all') {
      try {
        localStorage.setItem('preferredSeasonId', seasonFilter);
        if (filters.leagueId && filters.leagueId !== 'all') {
          localStorage.setItem('preferredSeasonId_' + filters.leagueId, seasonFilter);
        }
      } catch { }
    }
  }, [seasonFilter, filters.leagueId]);

  const selectedSeasonLabel = useMemo(() => {
    if (!seasonFilter || seasonFilter === 'all') return 'All Seasons';
    const selected = availableSeasons.find((s) => sameId(s.id, seasonFilter));
    if (!selected) return 'All Seasons';
    return `${formatSeasonDisplayLabel(selected)}`;
  }, [seasonFilter, availableSeasons]);

  const topTeammateLine = useMemo(() => {
    if (!playerId) return 'Top Teammate: No player selected';
    if (synergyLoading && !synergyError && !bestPairing) return 'Top Teammate: Loading...';
    if (synergyError && !bestPairing) return `Top Teammate: ${synergyError}`;
    if (participatedMatches === 0 && !bestPairing) return 'Top Teammate: No top teammate identified yet';
    if (!bestPairing) return 'Top Teammate: No top teammate identified yet';
    const wins = Number(bestPairing.winsTogether || 0);
    const winWord = wins === 1 ? 'win' : 'wins';
    return `Top Teammate: ${bestPairing.name || 'Player'} | ${wins} ${winWord} together | ${bestPairing.winRate}% win rate`;
  }, [playerId, synergyLoading, synergyError, participatedMatches, bestPairing]);

  const toughestRivalLine = useMemo(() => {
    if (!playerId) return 'No toughest opponent identified yet';
    if (synergyLoading && !synergyError && !toughestRival) return 'Toughest Rival: Loading...';
    if (synergyError && !toughestRival) return `Toughest Rival: ${synergyError}`;
    if (participatedMatches === 0 && !toughestRival) return 'No toughest opponent identified yet';
    if (!toughestRival || Number(toughestRival.lossesAgainst || 0) <= 0) {
      return 'No toughest opponent identified yet';
    }
    const losses = Number(toughestRival.lossesAgainst || 0);
    const lossWord = losses === 1 ? 'loss' : 'losses';
    const lossRateText = `${Number(toughestRival.lossRate || 0).toFixed(1).replace(/\.0$/, '')}%`;
    return `Toughest Rival: ${toughestRival.name || 'Player'} | ${losses} ${lossWord} | ${lossRateText} loss rate`;
  }, [playerId, synergyLoading, synergyError, participatedMatches, toughestRival]);

  const handleYearFilterChange = (value: string) => {
    dispatch(setYearFilter(value));
    setYearMenuOpen(false);
  };

  const handleLeagueFilterChange = (value: string) => {
    if (value === 'all') {
      setSeasonFilter('all');
      setAvailableSeasons([]);
    }
    dispatch(setLeagueFilter(value));
    setLeagueMenuOpen(false);
  };

  const handleSeasonFilterChange = (value: string) => {
    setSeasonFilter(value);
    setSeasonMenuOpen(false);
  };

  // Clear all filters
  const handleClearFilters = () => {
    dispatch(setYearFilter('all'));
    dispatch(setLeagueFilter('all'));
    setSeasonFilter('all');
    setSearch('');
    setSearchTerm('');
    setTeammates([]);
    setSearchTriggered(false);
    setShowTeammatePanel(false);
    setYearMenuOpen(false);
    setLeagueMenuOpen(false);
    setSeasonMenuOpen(false);
  };
  const defaultCareerHeading = getCms('player_career_heading', 'PERFORMANCE DASHBOARD');
  const dashboardTitle = playerName ? `${playerName} ${defaultCareerHeading}` : defaultCareerHeading;

  return (
    <Box
      sx={{
        minHeight: isEmbedded ? 'auto' : '100vh',
        background: isEmbedded ? 'transparent' : themeColors.surfaceBase,
        color: '#fff',
        overflowX: 'hidden',
        pt: 0,
        pb: isEmbedded ? 0 : 2,
        px: 0,
      }}
    >
      {!isEmbedded && (
        <PageHeader title={dashboardTitle}>
          {/* Search and Filters Section */}
          <Box sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: { xs: 2, md: 3 },
            px: { xs: 1, sm: 2, md: 3 },
            pb: { xs: 1.5, md: 0 },
            maxWidth: '1230px',
            width: '100%',
            mx: 'auto',
            position: 'relative',
            zIndex: 10,
            mb: { xs: 1.5, md: 0 },
          }}>
            {/* Search Input */}
            <Box
              ref={searchWrapperRef}
              sx={{
                width: { xs: '100%', md: 460 },
                minWidth: { md: 300 },
                maxWidth: { md: 480 },
                ml: 0,
                position: 'relative',
                zIndex: 20,
                mt: 0
              }}
            >
              <TextField
                variant="outlined"
                placeholder={getCms('page_player_career_search_placeholder', 'Search player name and hit enter...')}
                value={search}
                onFocus={() => {
                  setShowTeammatePanel(true);
                  if (!searchTriggered && !teammatesLoading) {
                    void fetchTeammates();
                  }
                }}
                onClick={() => {
                  setShowTeammatePanel(true);
                  if (!searchTriggered && !teammatesLoading) {
                    void fetchTeammates();
                  }
                }}
                onChange={(e) => {
                  const nextSearch = e.target.value;
                  setSearch(nextSearch);
                  setSearchTerm(nextSearch.trim());
                  if (!nextSearch.trim()) {
                    setSearchTerm('');
                  }
                  if (!showTeammatePanel) setShowTeammatePanel(true);
                  if (!searchTriggered && !teammatesLoading) {
                    void fetchTeammates();
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setSearchTerm(search.trim());
                    void fetchTeammates();
                    setShowTeammatePanel(true);
                    return;
                  }
                  if (e.key === 'Escape') {
                    setShowTeammatePanel(false);
                  }
                }}
                sx={{
                  width: { xs: '100%', md: '100%' },
                  '& .MuiOutlinedInput-root': {
                    height: { xs: 38, sm: 42 },
                    color: 'white',
                    backgroundColor: '#121316',
                    borderRadius: '14px',
                    '& fieldset': { borderColor: '#22242a', borderWidth: 1 },
                    '&:hover fieldset': { borderColor: '#32353e' },
                    '&.Mui-focused fieldset': { borderColor: 'rgba(255,255,255,0.25)', borderWidth: 1 }
                  },
                  '& .MuiInputBase-input': {
                    color: 'white',
                    fontSize: { xs: 13, sm: 14.5 },
                    py: 0.5,
                    fontFamily: 'var(--font-woodford-bourne-pro)',
                    '&::placeholder': { color: '#717d8f', opacity: 1 }
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <Box sx={{ mr: 3, ml: 0.5, display: 'flex', alignItems: 'center' }}>
                      <Image src={SearchIcon} alt="Search" width={25} height={25} />
                    </Box>
                  ),
                }}
              />

              {showTeammatePanel && (
                <Paper
                  elevation={6}
                  sx={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    right: 0,
                    zIndex: 100000,
                    mt: 0,
                    maxHeight: 320,
                    overflowY: 'auto',
                    borderRadius: 2,
                    background: '#1f1f1f',
                    backgroundColor: '#1f1f1f',
                    boxShadow: '0 12px 40px rgba(0,0,0,0.85)',
                    border: '1px solid rgba(255,255,255,0.25)',
                    p: 1.25,
                    '&::-webkit-scrollbar': { width: 6 },
                    '&::-webkit-scrollbar-thumb': {
                      background: 'rgba(255,255,255,0.25)',
                      borderRadius: 3
                    },
                  }}
                >
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13, mb: 0.75 }}>
                    {filters.leagueId === 'all' ? 'Players across selected leagues' : 'Players in selected league'}
                  </Typography>

                  {teammatesLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                      <CircularProgress size={22} />
                    </Box>
                  ) : !searchTriggered ? (
                    <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                      Press Enter to search players you have played with.
                    </Typography>
                  ) : teammates.length === 0 ? (
                    <Typography className="empty-state-message" sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                      No player data found for this filter.
                    </Typography>
                  ) : filteredTeammates.length === 0 ? (
                    <Typography className="empty-state-message" sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                      This player name is not found in selected league filters.
                    </Typography>
                  ) : (
                    <Grid container spacing={0.75}>
                      {filteredTeammates.map((p) => {
                        const displayName = formatPlayerDisplayName(p.firstName, p.lastName, p.name);
                        const teammateAvatarSrc = resolveProfileImageUrl(p.avatar);

                        return (
                          <Grid item xs={12} key={p.id}>
                            <Box
                              onClick={() => {
                                setShowTeammatePanel(false);
                                router.push(`/player/${p.id}/career`);
                              }}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                p: 0.75,
                                borderRadius: 1.5,
                                cursor: 'pointer',
                                bgcolor: 'rgba(255,255,255,0.07)',
                                transition: 'background .2s',
                                '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' },
                              }}
                            >
                              <Avatar
                                src={teammateAvatarSrc ?? undefined}
                                alt={displayName}
                                sx={{
                                  width: 34,
                                  height: 34,
                                  border: '1px solid rgba(255,255,255,0.25)',
                                  overflow: 'hidden',
                                  flexShrink: 0,
                                  bgcolor: teammateAvatarSrc ? 'transparent' : getAvatarBackgroundColor(displayName),
                                  color: '#fff',
                                  fontSize: 12,
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  '& .MuiAvatar-img': {
                                    width: '100% !important',
                                    height: '100% !important',
                                    objectFit: 'cover',
                                    display: 'block',
                                  },
                                }}
                              >
                                {!teammateAvatarSrc && getAvatarInitials({
                                  name: displayName,
                                  firstName: p.firstName,
                                  lastName: p.lastName,
                                })}
                              </Avatar>

                              <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography
                                  noWrap
                                  sx={{
                                    color: '#E5E7EB',
                                    fontWeight: 700,
                                    fontSize: 13,
                                    lineHeight: 1.15,
                                  }}
                                >
                                  {displayName}
                                </Typography>
                                {p.position && (
                                  <Typography
                                    sx={{
                                      color: '#9CA3AF',
                                      fontSize: 11,
                                      lineHeight: 1.1,
                                    }}
                                  >
                                    {getPositionShortForm(p.position)}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          </Grid>
                        );
                      })}
                    </Grid>
                  )}
                </Paper>
              )}
            </Box>

            {/* Filter Buttons */}
            <Box sx={{
              display: 'flex',
              gap: { xs: 0.75, sm: 1, md: 1.5 },
              flexWrap: 'nowrap',
              justifyContent: { xs: 'space-between', md: 'flex-end' },
              width: { xs: '100%', md: 'auto' },
              alignItems: 'center',
            }}>
              {/* Year Filter */}
              <div style={{
                flex: isDesktop ? 'none' : '1 1 0px',
                minWidth: isDesktop ? '146px' : 0,
                width: isDesktop ? 'auto' : '100%',
              }}>
                <button
                  ref={yearFilterButtonRef}
                  type="button"
                  onClick={() => {
                    setLeagueMenuOpen(false);
                    setSeasonMenuOpen(false);
                    setYearMenuOpen((prev) => !prev);
                  }}
                  style={{
                    height: isDesktop ? '42px' : '38px',
                    padding: isDesktop ? '0 10px 0 14px' : '0 6px 0 8px',
                    backgroundColor: '#16181d',
                    color: '#fff',
                    border: '1px solid #22242a',
                    borderRadius: '14px',
                    fontSize: isDesktop ? '14.5px' : '11.5px',
                    cursor: 'pointer',
                    outline: 'none',
                    width: '100%',
                    minWidth: 0,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                    whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-woodford-bourne-pro), sans-serif',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#32353e';
                    e.currentTarget.style.backgroundColor = '#1e2026';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#22242a';
                    e.currentTarget.style.backgroundColor = '#16181d';
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1, textAlign: 'left' }}>
                    {filters.year && filters.year !== 'all' ? filters.year : getCms('page_player_career_year_placeholder', 'All Years')}
                  </span>
                  <Box sx={{ width: { xs: 17, sm: 19 }, height: { xs: 17, sm: 19 }, borderRadius: '50%', border: '1px solid rgba(229,106,22,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ChevronDown size={isDesktop ? 12 : 10.5} color="#e56a16" />
                  </Box>
                </button>
                <Menu
                  anchorEl={yearFilterButtonRef.current}
                  open={yearMenuOpen}
                  onClose={() => setYearMenuOpen(false)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                  PaperProps={{
                    sx: {
                      mt: 0.5,
                      borderRadius: '12px',
                      border: '1px solid #22242a',
                      backgroundColor: '#16181d',
                      minWidth: yearFilterButtonRef.current?.offsetWidth || 148,
                      width: 'max-content',
                      maxWidth: '90vw',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                    }
                  }}
                  MenuListProps={{ sx: { py: 0.5 } }}
                >
                  {['all', ...availableYears.filter((y) => y !== 'all')].map((value) => (
                    <MenuItem
                      key={value}
                      selected={(filters.year || 'all') === value}
                      onClick={() => {
                        handleYearFilterChange(value);
                        setYearMenuOpen(false);
                      }}
                      sx={{
                        color: '#fff',
                        fontSize: 13,
                        minHeight: 34,
                        borderRadius: '6px',
                        mx: 0.5,
                        '&.Mui-selected': { backgroundColor: 'rgba(229,106,22,0.2)', color: '#fff' },
                        '&.Mui-selected:hover': { backgroundColor: 'rgba(229,106,22,0.28)' },
                        '&:hover': { backgroundColor: 'rgba(255,255,255,0.06)' },
                      }}
                    >
                      {value === 'all' ? getCms('page_player_career_year_placeholder', 'All Years') : value}
                    </MenuItem>
                  ))}
                </Menu>
              </div>

              {/* League Filter */}
              <div style={{
                flex: isDesktop ? 'none' : '1 1 0px',
                minWidth: isDesktop ? '146px' : 0,
                width: isDesktop ? 'auto' : '100%',
              }}>
                <button
                  ref={leagueFilterButtonRef}
                  type="button"
                  onClick={() => {
                    setYearMenuOpen(false);
                    setSeasonMenuOpen(false);
                    setLeagueMenuOpen((prev) => !prev);
                  }}
                  style={{
                    height: isDesktop ? '42px' : '38px',
                    padding: isDesktop ? '0 10px 0 14px' : '0 6px 0 8px',
                    backgroundColor: '#16181d',
                    color: '#fff',
                    border: '1px solid #22242a',
                    borderRadius: '14px',
                    fontSize: isDesktop ? '14.5px' : '11.5px',
                    cursor: 'pointer',
                    outline: 'none',
                    width: '100%',
                    minWidth: 0,
                    boxSizing: 'border-box',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                    fontFamily: 'var(--font-woodford-bourne-pro), sans-serif',
                    whiteSpace: 'nowrap',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#32353e';
                    e.currentTarget.style.backgroundColor = '#1e2026';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#22242a';
                    e.currentTarget.style.backgroundColor = '#16181d';
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1, textAlign: 'left' }}>
                    {selectedLeagueName || getCms('page_all_leagues_select_placeholder', 'All Leagues')}
                  </span>
                  <Box sx={{ width: { xs: 17, sm: 19 }, height: { xs: 17, sm: 19 }, borderRadius: '50%', border: '1px solid rgba(229,106,22,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ChevronDown size={isDesktop ? 12 : 10.5} color="#e56a16" />
                  </Box>
                </button>
                <Menu
                  anchorEl={leagueFilterButtonRef.current}
                  open={leagueMenuOpen}
                  onClose={() => setLeagueMenuOpen(false)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                  marginThreshold={null}
                  PaperProps={{
                    sx: {
                      mt: 0.5,
                      maxHeight: { xs: 240, sm: 280, md: 320 },
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      scrollbarWidth: 'thin',
                      scrollbarColor: 'rgba(255,255,255,0.35) rgba(255,255,255,0.08)',
                      '&::-webkit-scrollbar': { width: '8px' },
                      '&::-webkit-scrollbar-track': { background: 'rgba(255,255,255,0.08)' },
                      '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.35)', borderRadius: '999px' },
                      borderRadius: '12px',
                      border: '1px solid #22242a',
                      backgroundColor: '#16181d',
                      color: '#E5E7EB',
                      minWidth: leagueFilterButtonRef.current?.offsetWidth || 148,
                      width: 'max-content',
                      maxWidth: { xs: '92vw', sm: 'none' },
                      boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                    },
                    style: {
                      maxHeight: 'min(300px, calc(100vh - 160px))',
                    }
                  }}
                  MenuListProps={{ sx: { py: 0.5 } }}
                >
                  <MenuItem
                    onClick={() => {
                      handleLeagueFilterChange('all');
                      setLeagueMenuOpen(false);
                    }}
                    sx={{
                      borderRadius: 1.5,
                      mx: 0.5,
                      my: 0.25,
                      py: 1.25,
                      px: 1.5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      color: '#E5E7EB',
                      transition: 'all 0.2s ease',
                      background: (filters.leagueId || 'all') === 'all' ? 'rgba(229,106,22,0.2)' : 'transparent',
                      '&:hover': {
                        background: 'rgba(255,255,255,0.06)',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Trophy size={16} color={(filters.leagueId || 'all') === 'all' ? '#FFFFFF' : '#9CA3AF'} />
                    </ListItemIcon>
                    <ListItemText
                      primary="All Leagues"
                      sx={{
                        '& .MuiListItemText-primary': {
                          fontSize: '0.95rem',
                          fontWeight: (filters.leagueId || 'all') === 'all' ? 700 : 500,
                          letterSpacing: 0.2,
                          color: (filters.leagueId || 'all') === 'all' ? '#FFFFFF' : '#E5E7EB'
                        }
                      }}
                    />
                  </MenuItem>
                  {[...availableLeagues].sort((a: any, b: any) => {
                    const an = (a.name || '').toLowerCase();
                    const bn = (b.name || '').toLowerCase();
                    if (an < bn) return -1;
                    if (an > bn) return 1;
                    return String(a.id).localeCompare(String(b.id));
                  }).map((leagueItem: LeagueWithMatches & { name?: string }) => {
                    const isActive = sameId((filters.leagueId || 'all'), leagueItem.id);
                    const roleTag = getLeagueRoleTag(leagueItem, String(params?.id || ''));
                    return (
                      <MenuItem
                        key={leagueItem.id}
                        onClick={() => {
                          handleLeagueFilterChange(leagueItem.id);
                          setLeagueMenuOpen(false);
                        }}
                        sx={{
                          borderRadius: 1.5,
                          mx: 0.5,
                          my: 0.25,
                          py: 1.25,
                          px: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          color: '#E5E7EB',
                          transition: 'all 0.2s ease',
                          background: isActive ? 'rgba(229,106,22,0.2)' : 'transparent',
                          '&:hover': {
                            background: 'rgba(255,255,255,0.06)',
                          },
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Trophy size={16} color={isActive ? '#FFFFFF' : '#9CA3AF'} />
                        </ListItemIcon>
                        <ListItemText
                          primary={leagueItem.name || `League ${leagueItem.id}`}
                          sx={{
                            '& .MuiListItemText-primary': {
                              fontSize: '0.95rem',
                              fontWeight: isActive ? 700 : 500,
                              letterSpacing: 0.2,
                              color: isActive ? '#FFFFFF' : '#E5E7EB'
                            }
                          }}
                        />
                        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Box
                            sx={{
                              px: 1,
                              py: 0.25,
                              bgcolor: roleTag === 'Admin' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.15)',
                              color: roleTag === 'Admin' ? '#1F2937' : '#FFFFFF',
                              borderRadius: '9999px',
                              fontSize: 10,
                              fontWeight: 700,
                              letterSpacing: 0.3,
                              textTransform: 'uppercase',
                            }}
                          >
                            {roleTag === 'Admin' ? 'ADMIN' : 'MEMBER'}
                          </Box>
                        </Box>
                      </MenuItem>
                    );
                  })}
                </Menu>
              </div>

              {/* Season Filter */}
              <div style={{
                flex: isDesktop ? 'none' : '1 1 0px',
                minWidth: isDesktop ? '140px' : 0,
                width: isDesktop ? 'auto' : '100%',
              }}>
                <button
                  ref={seasonFilterButtonRef}
                  type="button"
                  onClick={() => {
                    if (filters.leagueId !== 'all') {
                      setYearMenuOpen(false);
                      setLeagueMenuOpen(false);
                      setSeasonMenuOpen((prev) => !prev);
                    }
                  }}
                  disabled={filters.leagueId === 'all'}
                  style={{
                    height: isDesktop ? '42px' : '38px',
                    padding: isDesktop ? '0 10px 0 14px' : '0 6px 0 8px',
                    backgroundColor: '#16181d',
                    color: '#fff',
                    border: '1px solid #22242a',
                    borderRadius: '14px',
                    fontSize: isDesktop ? '14.5px' : '11.5px',
                    cursor: filters.leagueId === 'all' ? 'not-allowed' : 'pointer',
                    outline: 'none',
                    width: '100%',
                    minWidth: 0,
                    opacity: filters.leagueId === 'all' ? 0.6 : 1,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                    fontFamily: 'var(--font-woodford-bourne-pro), sans-serif',
                    whiteSpace: 'nowrap',
                    transition: 'border-color 0.15s, background-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    if (!e.currentTarget.disabled) {
                      e.currentTarget.style.borderColor = '#32353e';
                      e.currentTarget.style.backgroundColor = '#1e2026';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!e.currentTarget.disabled) {
                      e.currentTarget.style.borderColor = '#22242a';
                      e.currentTarget.style.backgroundColor = '#16181d';
                    }
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1, textAlign: 'left' }}>
                    {selectedSeasonLabel}
                  </span>
                  <Box sx={{ width: { xs: 17, sm: 19 }, height: { xs: 17, sm: 19 }, borderRadius: '50%', border: '1px solid rgba(229,106,22,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ChevronDown size={isDesktop ? 12 : 10.5} color="#e56a16" />
                  </Box>
                </button>
                <Menu
                  anchorEl={seasonFilterButtonRef.current}
                  open={seasonMenuOpen && filters.leagueId !== 'all'}
                  onClose={() => setSeasonMenuOpen(false)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                  PaperProps={{
                    sx: {
                      mt: 0.5,
                      borderRadius: '12px',
                      border: '1px solid #22242a',
                      backgroundColor: '#16181d',
                      minWidth: seasonFilterButtonRef.current?.offsetWidth || 148,
                      width: 'max-content',
                      maxWidth: '90vw',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                    }
                  }}
                  MenuListProps={{ sx: { py: 0.5 } }}
                >
                  <MenuItem
                    selected={seasonFilter === 'all'}
                    onClick={() => {
                      handleSeasonFilterChange('all');
                      setSeasonMenuOpen(false);
                    }}
                    sx={{
                      color: '#fff',
                      fontSize: 13,
                      minHeight: 34,
                      borderRadius: '6px',
                      mx: 0.5,
                      '&.Mui-selected': { backgroundColor: 'rgba(229,106,22,0.2)', color: '#fff' },
                      '&.Mui-selected:hover': { backgroundColor: 'rgba(229,106,22,0.28)' },
                      '&:hover': { backgroundColor: 'rgba(255,255,255,0.06)' },
                    }}
                  >
                    {getCms('page_player_career_season_placeholder', 'All Seasons')}
                  </MenuItem>
                  {availableSeasons.map((season) => (
                    <MenuItem
                      key={season.id}
                      selected={sameId(seasonFilter, season.id)}
                      onClick={() => {
                        handleSeasonFilterChange(season.id);
                        setSeasonMenuOpen(false);
                      }}
                      sx={{
                        color: '#fff',
                        fontSize: 13,
                        minHeight: 34,
                        borderRadius: '6px',
                        mx: 0.5,
                        '&.Mui-selected': { backgroundColor: 'rgba(229,106,22,0.2)', color: '#fff' },
                        '&.Mui-selected:hover': { backgroundColor: 'rgba(229,106,22,0.28)' },
                        '&:hover': { backgroundColor: 'rgba(255,255,255,0.06)' },
                      }}
                    >
                      {formatSeasonDisplayLabel(season)}
                    </MenuItem>
                  ))}
                </Menu>
              </div>

              {/* Clear Button */}
              <Button
                variant="outlined"
                onClick={handleClearFilters}
                sx={{
                  color: '#fff',
                  height: isDesktop ? '42px' : '38px',
                  borderRadius: '14px',
                  borderColor: '#22242a',
                  borderWidth: '1px',
                  backgroundColor: '#16181d',
                  px: { xs: 1.25, sm: 2, md: 2.5 },
                  py: 0.5,
                  minWidth: 'auto',
                  flex: isDesktop ? 'none' : '0 0 auto',
                  flexShrink: 0,
                  fontWeight: 'bold',
                  fontSize: { xs: '11.5px', sm: '12.5px', md: '14.5px' },
                  fontFamily: 'var(--font-woodford-bourne-pro), sans-serif',
                  whiteSpace: 'nowrap',
                  textTransform: 'uppercase',
                  '&:hover': {
                    borderColor: '#32353e',
                    borderWidth: '1px',
                    backgroundColor: '#1e2026',
                  },
                }}
              >
                {getCms('page_player_career_clear_btn', 'CLEAR')}
              </Button>
            </Box>
          </Box>
        </PageHeader>
      )}

      {/* Main Content */}
      <Box sx={{ maxWidth: '1130px', mx: 'auto', px: isEmbedded ? 0 : { xs: 2, sm: 2, md: 3 }, mt: 0, position: 'relative' }}>
        {!isEmbedded && (
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            <PlayerViewToggle
              activeView="performance"
              onSelectView={(view) => {
                if (view === 'overview') {
                  router.push(`/player/${playerId}`);
                } else if (view === 'stats') {
                  router.push(`/player/${playerId}?openStats=true`);
                }
              }}
            />
          </Box>
        )}

        {loading && (
          <Box sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', zIndex: 100 }}>
            <CircularProgress size={22} sx={{ color: '#e56a16' }} />
          </Box>
        )}
        <Box sx={{ opacity: 1 }}>
          {/* Performance Over Time Chart */}
              <GlassCard ref={chartCardRef} sx={{ mb: 3, border: `2px solid ${themeColors.border}`, background: '#232528' }}>
            <Box sx={{ p: 0 }}>
              {/* Chart Header with toggles */}
              <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                p: 1.5,
                borderBottom: `1px solid ${themeColors.border}`,
                flexWrap: 'wrap',
                gap: 1
              }}>
                {/* Left side - League selector (independent per card) */}
                <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Button
                    size="small"
                    sx={{
                      background: chartLeague === 'all' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: chartLeague === 'all' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setChartLeague('all')}
                  >
                    All Leagues
                  </Button>
                  <Button
                    size="small"
                    sx={{
                      background: chartLeague === 'current' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: chartLeague === 'current' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setChartLeague('current')}
                  >
                    Current
                  </Button>
                </Box>

                {/* Right side - Time grouping toggles */}
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  {['weekly', 'monthly'].map((mode) => (
                    <Button
                      key={mode}
                      size="small"
                      sx={{
                        background: groupMode === mode ? themeColors.primary : '#2a2a2a',
                        color: themeColors.text,
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'capitalize',
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 1,
                        minWidth: 'auto',
                        '&:hover': { background: groupMode === mode ? themeColors.primary : '#3a3a3a' }
                      }}
                      onClick={() => setGroupMode(mode as 'weekly' | 'monthly')}
                    >
                      {mode}
                    </Button>
                  ))}
                </Box>
              </Box>

              {/* Chart Title */}
              <Box sx={{ textAlign: 'center', pt: 2, pb: 1, minHeight: 55, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                <Typography sx={{
                  fontSize: 16,
                  fontWeight: 'bold',
                  color: themeColors.primary,
                  textTransform: 'uppercase',
                  mb: 0.5,
                  minHeight: 24,
                  visibility: playerName ? 'visible' : 'hidden'
                }}>
                  {playerName || 'PLAYER'}
                </Typography>
                <Typography sx={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: themeColors.text,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5
                }}>
                  XP Performance Time Series
                </Typography>
              </Box>

              {/* Chart Container with Sticky Y-Axes */}
              {(() => {
                const activeData = chartData.length > 0 ? chartData : performanceData;
                const chartWidth = Math.max(containerWidth, activeData.length * 40);
                return (
                  <Box
                    sx={{
                      width: '100%',
                      display: 'flex',
                      position: 'relative',
                      height: { xs: 250, sm: 280, md: 300 },
                    }}
                  >
                    {/* Sticky Left Y-Axis */}
                    <Box
                      sx={{
                        width: 74,
                        flexShrink: 0,
                        height: '100%',
                        background: '#232528',
                        zIndex: 10,
                        position: 'relative',
                      }}
                    >
                      <ResponsiveContainer width={74} height="100%">
                        <ComposedChart
                          data={chartData.length > 0 ? chartData : performanceData}
                          margin={{ top: 10, left: 16, right: 0, bottom: groupMode === 'monthly' ? 65 : 75 }}
                        >
                          <YAxis
                            yAxisId="avg"
                            stroke={themeColors.textDim}
                            tick={{ fontSize: 10, fill: themeColors.textDim }}
                            tickFormatter={formatXpWithCommas}
                            width={58}
                            tickLine={{ stroke: themeColors.border }}
                            axisLine={{ stroke: themeColors.border }}
                            domain={[0, maxTotalPoints]}
                            label={{ value: 'Total XP', angle: -90, position: 'insideLeft', style: { fill: themeColors.textDim, fontSize: 10, textAnchor: 'middle' } }}
                          />
                          <YAxis
                            yAxisId="cum"
                            orientation="right"
                            hide={true}
                            domain={[0, maxCumulativePoints]}
                          />
                          {/* Dummy XAxis to reserve identical bottom spacing */}
                          <XAxis dataKey="label" tick={false} tickLine={false} axisLine={false} />
                          {/* Invisible Bar to force Y-axis generation */}
                          <Bar
                            yAxisId="avg"
                            dataKey="totalPoints"
                            fill="transparent"
                            stroke="transparent"
                            opacity={0}
                            isAnimationActive={false}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </Box>

                    {/* Scrollable Chart Content */}
                    <Box
                      ref={chartScrollRef}
                      sx={{
                        flexGrow: 1,
                        overflowX: 'scroll',
                        overflowY: 'hidden',
                        pb: 1,
                        height: '100%',
                        '&::-webkit-scrollbar': { height: 8 },
                        '&::-webkit-scrollbar-track': { background: 'rgba(255,255,255,0.15)', borderRadius: 4 },
                        '&::-webkit-scrollbar-thumb': {
                          background: themeColors.primary,
                          borderRadius: 4,
                        },
                      }}
                    >
                      <Box
                        sx={{
                          width: `${chartWidth}px`,
                          height: 'calc(100% - 8px)',
                        }}
                      >
                        <ResponsiveContainer width={chartWidth} height="100%">
                          <ComposedChart
                                key={chartTooltipNonce}
                            data={chartData.length > 0 ? chartData : performanceData}
                            margin={{ top: 10, left: 10, right: 10, bottom: groupMode === 'monthly' ? 65 : 75 }}
                                onMouseLeave={() => dismissChartTooltip()}
                            onClick={(state) => {
                              if (state && typeof state.activeTooltipIndex === 'number') {
                                const activeData = chartData.length > 0 ? chartData : performanceData;
                                const item = activeData[state.activeTooltipIndex];
                                if (item && item.year) {
                                  setActiveYear(item.year);
                                }
                                  } else {
                                    // Tapped empty chart space: hide the tooltip.
                                    dismissChartTooltip();
                              }
                            }}
                          >
                            <XAxis
                              dataKey="label"
                              tick={renderXAxisTick}
                              interval={0}
                              tickLine={{ stroke: themeColors.border }}
                              axisLine={{ stroke: themeColors.border }}
                            />
                            <YAxis
                              yAxisId="avg"
                              hide={true}
                              domain={[0, maxTotalPoints]}
                            />
                            <YAxis
                              yAxisId="cum"
                              orientation="right"
                              hide={true}
                              domain={[0, maxCumulativePoints]}
                            />
                            <Tooltip
                              isAnimationActive={false}
                                  wrapperStyle={{ pointerEvents: 'auto', zIndex: 1000 }}
                              cursor={{ fill: 'rgba(255, 255, 255, 0.05)', pointerEvents: 'none' }}
                              useTranslate3d={true}
                              content={({ active, payload, label }) => {
                                    chartTooltipActiveRef.current = !!(active && payload && payload.length);
                                if (!active || !payload || !payload.length) return null;
                                    const item: any = payload[0].payload;
                                    // Split the bar total so a big bar is never read as one
                                    // impossible match: match XP is what the match report
                                    // shows; achievement XP is the lump sum unlocked on
                                    // that date (e.g. Iron Will +400). Both add up to the
                                    // Total XP bar, and the row is one date, not one match.
                                    const totalXp = toStatNumber(item?.totalPoints);
                                    const matchXp = toStatNumber(item?.matchPoints ?? item?.totalPoints);
                                    const achievementXp = toStatNumber(item?.achievementPoints ?? 0);
                                    const cumulativeXp = toStatNumber(item?.cumulativePoints);
                                    const matchCount = toStatNumber(item?.matches ?? 1);
                                    const achievementNames: string[] = Array.isArray(item?.achievementNames) ? item.achievementNames : [];
                                return (
                                  <Box
                                        onClick={(e) => { e.stopPropagation(); dismissChartTooltip(); }}
                                    sx={{
                                      position: isMobile ? 'fixed' : 'relative',
                                      ...(isMobile ? {
                                        top: '50%',
                                        left: '50%',
                                        transform: 'translate(-50%, -50%)',
                                        zIndex: 9999,
                                      } : {}),
                                      background: themeColors.surfaceAlt,
                                      border: `1px solid ${themeColors.border}`,
                                      borderRadius: 1,
                                      p: 1.5,
                                      boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                                          pointerEvents: 'auto',
                                          cursor: 'pointer',
                                          minWidth: 180,
                                    }}
                                  >
                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                                    <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 1, color: themeColors.text }}>
                                      {label} {item?.year ? `(${item.year})` : ''}
                                    </Typography>
                                          <Box
                                            component="button"
                                            type="button"
                                            aria-label="Close tooltip"
                                            onClick={(e) => { e.stopPropagation(); dismissChartTooltip(); }}
                                            sx={{
                                              border: 'none',
                                              background: 'transparent',
                                              color: themeColors.textDim,
                                              cursor: 'pointer',
                                              p: 0.25,
                                              lineHeight: 1,
                                              display: 'flex',
                                              alignItems: 'center',
                                              '&:hover': { color: themeColors.text },
                                            }}
                                          >
                                            <CloseIcon sx={{ fontSize: 16 }} />
                                          </Box>
                                        </Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: themeColors.chartBar }} />
                                          <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                                            Total XP Points: <span style={{ color: themeColors.text, fontWeight: 'bold' }}>{formatXpWithCommas(totalXp)}</span>
                                          </Typography>
                                        </Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: themeColors.chartBar }} />
                                          <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                                            Match XP: <span style={{ color: themeColors.text, fontWeight: 'bold' }}>{formatXpWithCommas(matchXp)}</span>
                                          </Typography>
                                        </Box>
                                        {achievementXp > 0 && (
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: '#ffb300' }} />
                                            <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                                              Achievement XP: <span style={{ color: themeColors.text, fontWeight: 'bold' }}>{formatXpWithCommas(achievementXp)}</span>
                                            </Typography>
                                          </Box>
                                        )}
                                        {achievementNames.map((name: string) => (
                                          <Typography key={name} sx={{ fontSize: 10, color: themeColors.textDim, pl: 2.5 }}>
                                            {name}
                                          </Typography>
                                        ))}
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: themeColors.chartLine }} />
                                          <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                                            Cumulative XP Points: <span style={{ color: themeColors.text, fontWeight: 'bold' }}>{formatXpWithCommas(cumulativeXp)}</span>
                                          </Typography>
                                        </Box>
                                        <Typography sx={{ fontSize: 10, color: themeColors.textDim, mt: 0.5 }}>
                                          {matchCount} {matchCount === 1 ? 'match' : 'matches'} on this date — tap outside or ✕ to close
                                        </Typography>
                                  </Box>
                                );
                              }}
                            />

                            {/* Bars for average points - Green/Teal */}
                            <Bar
                              yAxisId="avg"
                              dataKey="totalPoints"
                              fill={themeColors.chartBar}
                              name="Total XP Points"
                              maxBarSize={35}
                              radius={[3, 3, 0, 0]}
                              isAnimationActive={false}
                            />

                            {/* Line for cumulative points - Magenta/Pink */}
                            <Line
                              yAxisId="cum"
                              type="monotone"
                              dataKey="cumulativePoints"
                              name="Cumulative XP Points"
                              stroke={themeColors.chartLine}
                              strokeWidth={2}
                              dot={{ r: 3, stroke: themeColors.chartLine, strokeWidth: 1, fill: themeColors.chartLine }}
                              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2, fill: themeColors.chartLine }}
                              isAnimationActive={false}
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </Box>
                    </Box>

                    {/* Sticky Right Y-Axis */}
                    <Box
                      sx={{
                        width: 88,
                        flexShrink: 0,
                        height: '100%',
                        background: '#232528',
                        zIndex: 10,
                        position: 'relative',
                      }}
                    >
                      <ResponsiveContainer width={88} height="100%">
                        <ComposedChart
                          data={chartData.length > 0 ? chartData : performanceData}
                          margin={{ top: 10, left: 0, right: 18, bottom: groupMode === 'monthly' ? 65 : 75 }}
                        >
                          <YAxis
                            yAxisId="avg"
                            hide={true}
                            domain={[0, maxTotalPoints]}
                          />
                          <YAxis
                            yAxisId="cum"
                            orientation="right"
                            stroke={themeColors.textDim}
                            tick={{ fontSize: 10, fill: themeColors.textDim }}
                            tickFormatter={formatXpWithCommas}
                            width={70}
                            tickLine={{ stroke: themeColors.border }}
                            axisLine={{ stroke: themeColors.border }}
                            domain={[0, maxCumulativePoints]}
                            tickCount={5}
                            ticks={cumulativeTicks}
                            label={{ value: 'Cumulative XP', angle: 90, position: 'insideRight', style: { fill: themeColors.textDim, fontSize: 10, textAnchor: 'middle' } }}
                          />
                          {/* Dummy XAxis to reserve identical bottom spacing */}
                          <XAxis dataKey="label" tick={false} tickLine={false} axisLine={false} />
                          {/* Invisible Line to force Y-axis generation */}
                          <Line
                            yAxisId="cum"
                            type="monotone"
                            dataKey="cumulativePoints"
                            stroke="transparent"
                            fill="transparent"
                            opacity={0}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </Box>
                  </Box>
                );
              })()}

              {/* Chart horizontal scroll indicator (mobile only message) */}
              {chartHasHorizontalOverflow && (
                <Box
                  sx={{
                    pl: '74px',
                    pr: '88px',
                    mt: -4,
                    pb: 2,
                    display: { xs: 'block', sm: 'none' },
                  }}
                >
                  <Typography sx={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.75)', textAlign: 'center' }}>
                    Scroll chart left/right from the date labels
                  </Typography>
                </Box>
              )}

              {/* Legend */}
              <Box sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: { xs: 2, sm: 3 },
                px: 1.5,
                pb: 2,
                pt: 2,
                backgroundColor: '#383a3f',
                borderTop: `1px solid ${themeColors.border}`,
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ width: 14, height: 10, borderRadius: 1, background: themeColors.chartBar }} />
                  <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                    {getCms('page_player_career_total_xp_legend', 'Total XP Points')}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Box sx={{ width: 14, height: 3, borderRadius: 1, background: themeColors.chartLine }} />
                  <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                    {getCms('page_player_career_cumulative_xp_legend', 'Cumulative XP Points')}
                  </Typography>
                </Box>
                {chartLeague === 'all' && (!filters.year || filters.year === 'all') && careerTotalXp > 0 && (() => {
                  const activeData = chartData.length > 0 ? chartData : performanceData;
                  const latestMatchCumulative = activeData.length > 0 ? toStatNumber(activeData[activeData.length - 1]?.cumulativePoints) : 0;
                  if (careerTotalXp <= latestMatchCumulative) return null;
                  return (
                    <Typography sx={{ fontSize: 11, color: themeColors.textDim }}>
                      Career Total XP (incl. achievements): <span style={{ color: themeColors.text, fontWeight: 700 }}>{formatXpWithCommas(careerTotalXp)}</span>
                    </Typography>
                  );
                })()}
              </Box>
                  <Typography sx={{ fontSize: 11, color: themeColors.textDim, textAlign: 'center', px: 2, pb: 2 }}>
                    Each bar is the total XP for that date (all matches that day), including any achievement XP unlocked on that date. Tap a bar to see the Match XP / Achievement XP breakdown.
                  </Typography>
            </Box>
          </GlassCard>

          {/* Influence and Win/Loss Row */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* Influence Radar Chart */}
            <Grid item xs={12} md={6}>
              <GlassCard sx={{ background: '#27292d' }}>
                {/* Header with toggle */}
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'flex-start',
                  alignItems: 'center',
                  p: 1.5,
                  borderBottom: `1px solid ${themeColors.border}`,
                  flexWrap: 'wrap',
                  gap: 0.5
                }}>
                  <Button
                    size="small"
                    sx={{
                      background: influenceLeague === 'all' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: influenceLeague === 'all' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setInfluenceLeague('all')}
                  >
                    {getCms('page_player_career_influence_all_leagues_btn', 'All Leagues')}
                  </Button>
                  <Button
                    size="small"
                    sx={{
                      background: influenceLeague === 'current' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: influenceLeague === 'current' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setInfluenceLeague('current')}
                  >
                    {getCms('page_player_career_influence_current_btn', 'Current')}
                  </Button>
                </Box>

                <CardContent sx={{ p: 2, pt: 1, pb: 1 }}>
                  {/* Title */}
                  <Typography sx={{
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: themeColors.text,
                    textAlign: 'center',
                    textTransform: 'uppercase',
                    mb: 1
                  }}>
                    {getCms('page_player_career_influence_title', 'INFLUENCE')}
                  </Typography>

                  <Box sx={{ height: 160 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart
                        data={influenceRadarData}
                        outerRadius={55}
                        margin={{ top: 5, right: 5, bottom: 5, left: 5 }}
                      >
                        <PolarGrid
                          gridType="polygon"
                          stroke={themeColors.border}
                          strokeWidth={1}
                        />
                        <PolarAngleAxis
                          dataKey="metric"
                          tick={{ fontSize: 8, fill: themeColors.textDim }}
                          tickSize={8}
                          reversed={false}
                          scale="auto"
                        />
                        <PolarRadiusAxis
                          tick={{ fontSize: 7, fill: themeColors.textFaint }}
                          tickCount={5}
                          angle={90}
                          allowDecimals={false}
                          domain={[0, 'dataMax + 1']}
                        />

                        {/* Player Data - Green */}
                        <Radar
                          name={playerName || 'Player'}
                          dataKey={playerName || 'Player'}
                          stroke={themeColors.chartBar}
                          fill={themeColors.chartBar}
                          fillOpacity={0.2}
                          strokeWidth={2}
                          dot={{ r: 2, fill: themeColors.chartBar }}
                          isAnimationActive={false}
                        />

                        {/* League Average - Pink */}
                        <Radar
                          name="League Avg"
                          dataKey="League Avg"
                          stroke={themeColors.pink}
                          fill={themeColors.pink}
                          fillOpacity={0.2}
                          strokeWidth={2}
                          dot={{ r: 2, fill: themeColors.pink }}
                          isAnimationActive={false}
                        />

                        <Tooltip
                          isAnimationActive={false}
                          wrapperStyle={{ pointerEvents: 'none', zIndex: 1000 }}
                          useTranslate3d={true}
                          contentStyle={{
                            background: themeColors.surfaceAlt,
                            border: `1px solid ${themeColors.border}`,
                            borderRadius: 4,
                            color: themeColors.text,
                            fontSize: 10,
                            pointerEvents: 'none',
                          }}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </Box>
                </CardContent>
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 3,
                  pb: 2,
                  pt: 2,
                  backgroundColor: '#383a3f',
                  borderTop: `1px solid ${themeColors.border}`,
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 10, height: 3, backgroundColor: themeColors.chartBar, borderRadius: 1 }} />
                    <Typography sx={{ fontSize: 10, color: themeColors.textDim }}>
                      {playerName || 'Player'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 10, height: 3, backgroundColor: themeColors.pink, borderRadius: 1 }} />
                    <Typography sx={{ fontSize: 10, color: themeColors.textDim }}>
                      {getCms('page_player_career_table_header_league_avg', 'League Average')}
                    </Typography>
                  </Box>
                </Box>
              </GlassCard>
            </Grid>

            {/* Win/Loss Pie Chart */}
            <Grid item xs={12} md={6}>
              <GlassCard sx={{ background: '#27292d' }}>
                {/* Header with toggle */}
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'flex-start',
                  alignItems: 'center',
                  p: 1.5,

                  borderBottom: `1px solid ${themeColors.border}`,
                  flexWrap: 'wrap',
                  gap: 0.5
                }}>
                  <Button
                    size="small"
                    sx={{
                      background: winLossLeague === 'all' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: winLossLeague === 'all' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setWinLossLeague('all')}
                  >
                    {getCms('page_player_career_influence_all_leagues_btn', 'All Leagues')}
                  </Button>
                  <Button
                    size="small"
                    sx={{
                      background: winLossLeague === 'current' ? themeColors.primary : '#2a2a2a',
                      color: themeColors.text,
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.2,
                      py: 0.4,
                      borderRadius: 1,
                      minWidth: 'auto',
                      '&:hover': { background: winLossLeague === 'current' ? themeColors.primary : '#3a3a3a' }
                    }}
                    onClick={() => setWinLossLeague('current')}
                  >
                    {getCms('page_player_career_influence_current_btn', 'Current')}
                  </Button>
                </Box>

                <CardContent sx={{ p: 2, pt: 1, pb: 1 }}>
                  {/* Title */}
                  <Typography sx={{
                    fontSize: 14,
                    fontWeight: 'bold',
                    color: themeColors.text,
                    textAlign: 'center',
                    textTransform: 'uppercase',
                    mb: 1
                  }}>
                    {getCms('page_player_career_winloss_title', 'WON/LOSS/DRAW')}
                  </Typography>

                  <Box sx={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={actualWinLossData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={55}
                          paddingAngle={2}
                          startAngle={90}
                          endAngle={450}
                          label={false}
                          labelLine={false}
                          isAnimationActive={false}
                          activeShape={false}
                        />
                        <Tooltip
                          isAnimationActive={false}
                          wrapperStyle={{ pointerEvents: 'none', zIndex: 1000 }}
                          useTranslate3d={true}
                          content={({ active, payload }: any) => {
                            if (!active || !payload || !payload.length) return null;
                            const entry = payload[0];
                            const item = entry.payload;
                            const name = entry.name;
                            const value = entry.value;
                            const color = item.color || entry.color || themeColors.text;
                            return (
                              <Box
                                sx={{
                                  background: themeColors.surfaceAlt,
                                  border: `1px solid ${themeColors.border}`,
                                  borderRadius: 1,
                                  p: 1.2,
                                  boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                                  pointerEvents: 'none',
                                }}
                              >
                                <Typography
                                  sx={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: color,
                                    textTransform: 'uppercase',
                                  }}
                                >
                                  {name} : {value}%
                                </Typography>
                              </Box>
                            );
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>

                </CardContent>
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 2,
                  pb: 2,
                  pt: 2,
                  backgroundColor: '#383a3f',
                  borderTop: `1px solid ${themeColors.border}`,
                }}>
                  {actualWinLossData.map((entry: any, index: number) => (
                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Box sx={{
                        width: 10, height: 10, borderRadius: '50%',
                        backgroundColor: entry.color
                      }} />
                      <Typography sx={{ fontSize: 10, color: themeColors.textDim }}>
                        {entry.name} {entry.value}%
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </GlassCard>
            </Grid>
          </Grid>

          {/* IMPACT Section */}
          <GlassCard sx={{ mb: 3, background: '#232427' }}>
            {/* Orange Header */}
            <Box sx={{
              // background: themeColors.primary, 
              px: 2,
              py: 1,

              borderRadius: '8px 8px 0 0'
            }}>
              <Typography sx={{
                fontSize: { xs: 14, md: 16 },
                fontWeight: 'bold',
                color: themeColors.text,
                pl: { xs: 1.5, md: 5 },
                pt: 1,
                textTransform: 'uppercase'
              }}>
                {getCms('page_player_career_impact_title', 'IMPACT')}
              </Typography>
            </Box>

            <Box sx={{ p: 2 }}>
              <Grid container spacing={2} alignItems="flex-start">
                {/* Tables Container */}
                <Grid item xs={12} md={12} sx={{ px: { xs: 1, md: 0 } }}>
                  {/* First Table - Expected Per Match */}
                  <Table
                    size="small"
                    sx={{
                      mb: 2,
                      width: '100%',
                      tableLayout: 'fixed',
                      '& .MuiTableCell-root:first-of-type': { pl: { xs: 1.2, md: 5 } },
                    }}
                  >
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#202124' }}>
                        <TableCell sx={{ width: { xs: '48%', md: '55%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_metric', 'Metric')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '22%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_your_stats', 'Your Stats')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '30%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_league_avg', 'League Average')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(() => {
                        const current = yourStats;
                        const totalMatches = current.n;
                        const expectedGoalsPerMatch = totalMatches > 0 ? current.goals / totalMatches : 0;
                        const expectedAssistsPerMatch = totalMatches > 0 ? current.assists / totalMatches : 0;
                        const expectedCleanSheetsPerMatch = totalMatches > 0 ? current.cleanSheets / totalMatches : 0;
                        const winRate = current.winRate;

                        const impactRowsFromApi = careerDashboardData?.impactRows as Array<any> | undefined;
                        const xgApi = impactRowsFromApi?.find((r) => r.metric?.includes('xG') || r.metric?.includes('goal'));
                        const xaApi = impactRowsFromApi?.find((r) => r.metric?.includes('xA') || r.metric?.includes('assist'));
                        const xcsApi = impactRowsFromApi?.find((r) => r.metric?.includes('xCS') || r.metric?.includes('Clean Sheet'));
                        const wrApi = impactRowsFromApi?.find((r) => r.metric?.includes('Win rate') || r.metric?.includes('win'));

                        const leagueAverage = currentImpactLeagueAvg || createEmptyLeagueMetrics();

                        const displayXg = xgApi?.leagueAverage !== undefined ? xgApi.leagueAverage : formatStatDecimal(leagueAverage.expectedGoals !== undefined ? leagueAverage.expectedGoals : leagueAverage.goals);
                        const displayXa = xaApi?.leagueAverage !== undefined ? xaApi.leagueAverage : formatStatDecimal(leagueAverage.expectedAssists !== undefined ? leagueAverage.expectedAssists : leagueAverage.assists);
                        const displayXcs = xcsApi?.leagueAverage !== undefined ? xcsApi.leagueAverage : formatStatDecimal(leagueAverage.expectedCleanSheets !== undefined ? leagueAverage.expectedCleanSheets : leagueAverage.cleanSheets);
                        const displayWinRate = wrApi?.leagueAverage !== undefined ? wrApi.leagueAverage : (leagueAverage.winRate !== undefined ? `${leagueAverage.winRate.toFixed(0)}%` : '-');

                        return (
                          <>
                            <TableRow>
                              <TableCell sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{getCms('page_player_career_xg_label', 'Expected to score a goal (xG)')}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{formatStatDecimal(expectedGoalsPerMatch)}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{displayXg}</TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{getCms('page_player_career_xa_label', 'Expected to assist a goal (xA)')}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{formatStatDecimal(expectedAssistsPerMatch)}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{displayXa}</TableCell>
                            </TableRow>
                            <TableRow>
                              <TableCell sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{getCms('page_player_career_xcs_label', 'Expected to keep Clean Sheet (xCS)')}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{formatStatDecimal(expectedCleanSheetsPerMatch)}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{displayXcs}</TableCell>
                            </TableRow>
                            <TableRow sx={{ bgcolor: '#383a3e' }}>
                              <TableCell sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, bgcolor: '#383a3e' }}>{getCms('page_player_career_winrate_label', 'Win rate')}</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, bgcolor: '#383a3e' }}>{winRate.toFixed(0)}%</TableCell>
                              <TableCell align="center" sx={{ fontSize: 11, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, bgcolor: '#383a3e' }}>
                                {displayWinRate}
                              </TableCell>
                            </TableRow>
                          </>
                        );
                      })()}
                    </TableBody>
                  </Table>

                  {/* Second Table - Actual Stats */}
                  <Table
                    size="small"
                    sx={{
                      width: '100%',
                      tableLayout: 'fixed',
                      '& .MuiTableCell-root:first-of-type': { pl: { xs: 1.2, md: 5 } },
                    }}
                  >
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#202124' }}>
                        <TableCell sx={{ width: { xs: '48%', md: '55%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_metric', 'Metric')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '22%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_your_stats', 'Your Stats')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '30%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_league_avg', 'League Average')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(() => {
                        return leagueComparisonRows.map((row) => {
                          const isContribution = row.metric === 'Game Contribution Index';
                          return (
                            <TableRow key={row.metric} sx={isContribution ? { bgcolor: '#383a3e' } : undefined}>
                              <TableCell
                                sx={{
                                  fontSize: 11,
                                  py: 0.8,
                                  color: themeColors.text,
                                  borderBottom: `1px solid ${themeColors.border}`,
                                  ...(isContribution ? { bgcolor: '#383a3e' } : {})
                                }}
                              >
                                {getMetricCmsLabel(row.metric)}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{
                                  fontSize: 11,
                                  py: 0.8,
                                  color: themeColors.text,
                                  borderBottom: `1px solid ${themeColors.border}`,
                                  ...(isContribution ? { bgcolor: '#383a3e' } : {})
                                }}
                              >
                                {row.yourDisplay}
                              </TableCell>
                              <TableCell
                                align="center"
                                sx={{
                                  fontSize: 11,
                                  py: 0.8,
                                  color: row.leagueAverage > 0 ? themeColors.text : themeColors.textDim,
                                  borderBottom: `1px solid ${themeColors.border}`,
                                  ...(isContribution ? { bgcolor: '#383a3e' } : {})
                                }}
                              >
                                {row.leagueDisplay}
                              </TableCell>
                            </TableRow>
                          );
                        });
                      })()}
                    </TableBody>
                  </Table>
                </Grid>
              </Grid>
            </Box>
          </GlassCard>

          {/* YOUR TOP STRENGTHS Section */}
          <GlassCard sx={{ mb: 3, background: '#27292d' }}>
            {/* Orange Header */}
            <Box sx={{
              // background: '#202124', 
              px: 2,
              py: 1,
              borderRadius: '8px 8px 0 0'
            }}>
              <Typography sx={{
                fontSize: 14,
                fontWeight: 'bold',
                color: themeColors.text,
                pl: { xs: 1.5, md: 5 },
                pt: 1,
                textTransform: 'uppercase'
              }}>
                {getCms('page_player_career_strengths_title', 'YOUR TOP STRENGTHS')}
              </Typography>
            </Box>

            <Box sx={{ p: 2 }}>
              <Grid container spacing={2} alignItems="flex-start">
                <Grid item xs={12} md={12} sx={{ px: { xs: 1, md: 0 } }}>
                  <Table
                    size="small"
                    sx={{
                      width: '100%',
                      tableLayout: 'fixed',
                      '& .MuiTableCell-root:first-of-type': { pl: { xs: 1.2, md: 5 } },
                    }}
                  >
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#202124' }}>
                        <TableCell sx={{ width: { xs: '48%', md: '55%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_metric', 'Metric')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '22%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_your_stats', 'Your Stats')}</TableCell>
                        <TableCell align="center" sx={{ width: { xs: '30%', md: '22.5%' }, fontSize: { xs: 10, md: 11 }, fontWeight: 'bold', py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}`, lineHeight: 1.2 }}>{getCms('page_player_career_table_header_league_avg', 'League Average')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topStrengthRows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} align="center" sx={{ fontSize: { xs: 10, md: 11 }, py: 2, color: themeColors.textDim, borderBottom: `1px solid ${themeColors.border}` }}>
                            {getCms('page_player_career_strengths_empty', 'No strengths identified yet. Play more matches to unlock your strengths.')}
                          </TableCell>
                        </TableRow>
                      ) : (
                        topStrengthRows.map((row) => {
                          return (
                            <TableRow key={row.metric}>
                              <TableCell sx={{ fontSize: { xs: 10, md: 11 }, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{getMetricCmsLabel(row.metric)}</TableCell>
                              <TableCell align="center" sx={{ fontSize: { xs: 10, md: 11 }, py: 0.8, color: themeColors.text, borderBottom: `1px solid ${themeColors.border}` }}>{row.yourDisplay}</TableCell>
                              <TableCell align="center" sx={{ py: 0.8, borderBottom: `1px solid ${themeColors.border}` }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                                  <Typography sx={{ fontSize: { xs: 10, md: 11 }, color: row.leagueAverage > 0 ? themeColors.text : themeColors.textDim }}>
                                    {row.leagueDisplay}
                                  </Typography>
                                </Box>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                  {topStrengthNote && (
                    <Typography sx={{ fontSize: 11, mt: 1.5, pl: { xs: 1.5, md: 5 }, color: themeColors.textDim }}>
                      {topStrengthNote}
                    </Typography>
                  )}
                  {strongestNarrative && (
                    <Box
                      sx={{
                        mt: 2,
                        mx: { xs: 1.2, md: 5 },
                        p: 2,
                        borderRadius: 1,
                        background: 'linear-gradient(135deg, rgba(76,175,80,0.12) 0%, rgba(76,175,80,0.06) 100%)',
                        border: '1px solid rgba(76,175,80,0.3)',
                        borderLeft: '4px solid #4CAF50',
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 10,
                          fontWeight: 'bold',
                          color: '#4CAF50',
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                          mb: 0.5,
                        }}
                      >
                        {getCms('page_player_career_key_insight_title', 'Key Insight / Top Strength')}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: '#fff',
                          lineHeight: 1.4,
                        }}
                      >
                        {strongestNarrative.message}
                      </Typography>
                    </Box>
                  )}
                </Grid>
              </Grid>
            </Box>
          </GlassCard>

          {/* FOCUS AREA Section (private: only when viewing your own dashboard) */}
          {canViewPersonalSections && (
            <Box
              sx={{
                mt: 3,
                mx: { xs: 1.2, md: 5 },
                p: 2,
                borderRadius: 1,
                background: 'linear-gradient(135deg, rgba(229,106,22,0.12) 0%, rgba(207,35,38,0.12) 100%)',
                border: '1px solid rgba(229,106,22,0.3)',
                borderLeft: `4px solid ${themeColors.primary}`,
                mb: 3,
              }}
            >
              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 'bold',
                  color: themeColors.primary,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  mb: 0.5,
                }}
              >
                {getCms('page_player_career_focus_title', 'FOCUS AREA')}
              </Typography>
              <Typography
                sx={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#fff',
                  lineHeight: 1.4,
                }}
              >
                {focusSuggestion}
              </Typography>
            </Box>
          )}

          {/* Play Best With + Rivalries */}
          <Box sx={{ mb: 2 }}>
            <Typography sx={{
              fontSize: 13,
              fontWeight: 'bold',
              mb: 1,
              textAlign: 'center',
              lineHeight: 1.45,
              color: themeColors.text
            }}>
              {topTeammateLine}
            </Typography>

            <Typography sx={{
              fontSize: 13,
              fontWeight: 'bold',
              textAlign: 'center',
              lineHeight: 1.45,
              color: toughestRivalLine === 'No toughest opponent identified yet' ? themeColors.textDim : themeColors.text
            }}>
              {toughestRivalLine}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
    // </Box>
  );
}
