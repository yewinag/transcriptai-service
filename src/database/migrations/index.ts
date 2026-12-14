// Every schema change, in the order it was applied. Add new migrations at the end
// and never edit one that has run against a shared database.
import { VideosAndExtractions1765000000001 } from './0001-videos-and-extractions.js';
import { TranscriptsSegmentsWarningsPayloads1765000000002 } from './0002-transcripts-segments-warnings-payloads.js';
import { TranscriptSelections1765000000003 } from './0003-transcript-selections.js';
import { ProductTables1765000000004 } from './0004-product-tables.js';
import { UserName1765000000005 } from './0005-user-name.js';
import { UserAccountFields1765000000006 } from './0006-user-account-fields.js';
import { RefreshTokens1765000000007 } from './0007-refresh-tokens.js';
import { AiUsageLogs1765000000008 } from './0008-ai-usage-logs.js';
import { AiResults1765000000009 } from './0009-ai-results.js';
import { UserAdminRole1765000000010 } from './0010-user-admin-role.js';
import { AdminPlans1765000000011 } from './0011-admin-plans.js';
import { PlanExpiry1765000000012 } from './0012-plan-expiry.js';
import { AiUsageGuest1765000000013 } from './0013-ai-usage-guest.js';
import { Feedback1765000000014 } from './0014-feedback.js';
import { SupportChat1765000000015 } from './0015-support-chat.js';
import { SupportRating1765000000016 } from './0016-support-rating.js';
import { TranscriptReview1765000000017 } from './0017-transcript-review.js';
import { AiConversations1702396800000 } from './0018-ai-conversations.js';
import { ProMonthlyYearly1765000000019 } from './0019-pro-monthly-yearly.js';

export const MIGRATIONS = [
  VideosAndExtractions1765000000001,
  TranscriptsSegmentsWarningsPayloads1765000000002,
  TranscriptSelections1765000000003,
  ProductTables1765000000004,
  UserName1765000000005,
  UserAccountFields1765000000006,
  RefreshTokens1765000000007,
  AiUsageLogs1765000000008,
  AiResults1765000000009,
  UserAdminRole1765000000010,
  AdminPlans1765000000011,
  PlanExpiry1765000000012,
  AiUsageGuest1765000000013,
  Feedback1765000000014,
  SupportChat1765000000015,
  SupportRating1765000000016,
  TranscriptReview1765000000017,
  AiConversations1702396800000,
  ProMonthlyYearly1765000000019,
];
