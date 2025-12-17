import { ClientEvent, RiskBreakdown, RiskLevel } from '../types';

// Helper: Clamp a value between min and max
const clamp = (num: number, min: number, max: number) => Math.min(Math.max(num, min), max);

interface Metrics {
  avgResponseHours14d: number;
  avgResponseHours60d: number;
  cancelRate14d: number;
  cancelRate60d: number;
  avgDaysToPay14d: number;
  avgDaysToPay60d: number;
  avgSentiment14d: number;
  featureCount14d: number;
  featureCount60d: number;
}

const calculateMetrics = (events: ClientEvent[], now: number): Metrics => {
  const day = 86400000;
  const events14d = events.filter(e => e.timestamp > now - 14 * day);
  const events60d = events.filter(e => e.timestamp > now - 60 * day);

  // Email
  const emails14 = events14d.filter(e => e.type === 'email_response_hours');
  const emails60 = events60d.filter(e => e.type === 'email_response_hours');
  const avgResponseHours14d = emails14.length ? emails14.reduce((sum, e) => sum + e.value, 0) / emails14.length : 0;
  const avgResponseHours60d = emails60.length ? emails60.reduce((sum, e) => sum + e.value, 0) / emails60.length : 1; // avoid div by 0

  // Meetings
  const meetings14 = events14d.filter(e => e.type === 'meeting_canceled' || e.type === 'meeting_attended');
  const meetings60 = events60d.filter(e => e.type === 'meeting_canceled' || e.type === 'meeting_attended');
  
  const calcCancelRate = (evs: ClientEvent[]) => {
    if (!evs.length) return 0;
    const canceled = evs.filter(e => e.type === 'meeting_canceled').length;
    return canceled / evs.length;
  };
  
  const cancelRate14d = calcCancelRate(meetings14);
  const cancelRate60d = calcCancelRate(meetings60);

  // Payments
  const payments14 = events14d.filter(e => e.type === 'payment_days_to_pay');
  const payments60 = events60d.filter(e => e.type === 'payment_days_to_pay');
  const avgDaysToPay14d = payments14.length ? payments14.reduce((sum, e) => sum + e.value, 0) / payments14.length : 0;
  const avgDaysToPay60d = payments60.length ? payments60.reduce((sum, e) => sum + e.value, 0) / payments60.length : 1;

  // Sentiment
  const support14 = events14d.filter(e => e.type === 'ticket_sentiment');
  const avgSentiment14d = support14.length ? support14.reduce((sum, e) => sum + e.value, 0) / support14.length : 0;

  // Features
  const features14 = new Set(events14d.filter(e => e.type === 'feature_used').map(e => e.meta?.feature)).size;
  const features60 = new Set(events60d.filter(e => e.type === 'feature_used').map(e => e.meta?.feature)).size;

  return {
    avgResponseHours14d,
    avgResponseHours60d,
    cancelRate14d,
    cancelRate60d,
    avgDaysToPay14d,
    avgDaysToPay60d,
    avgSentiment14d,
    featureCount14d: features14,
    featureCount60d: features60
  };
};

export const calculateHealthScore = (events: ClientEvent[]) => {
  const now = Date.now();
  const m = calculateMetrics(events, now);

  // 1. Email Slowdown Risk
  // If recent response time is much slower than usual
  const emailRatio = m.avgResponseHours14d / Math.max(m.avgResponseHours60d, 1);
  const riskEmail = clamp((emailRatio - 1) / 0.5, 0, 1);

  // 2. Meeting Cancellation Risk
  // Increase in cancellation rate
  const meetingDelta = m.cancelRate14d - m.cancelRate60d;
  const riskMeetings = clamp(meetingDelta / 0.25, 0, 1);

  // 3. Payment Velocity Risk
  // Slower payments
  const paymentRatio = m.avgDaysToPay14d / Math.max(m.avgDaysToPay60d, 1);
  const riskPayment = clamp((paymentRatio - 1) / 0.4, 0, 1);

  // 4. Support Sentiment Risk
  // Negative sentiment (-1) is high risk. 
  // If avgSentiment is -0.5, risk should be high.
  // Formula: if sentiment is negative, risk goes up.
  const riskSupport = clamp(m.avgSentiment14d < 0 ? Math.abs(m.avgSentiment14d) : 0, 0, 1);

  // 5. Feature Adoption Decline Risk
  // Fewer features used recently
  const adoptionRatio = m.featureCount14d / Math.max(m.featureCount60d, 1);
  const riskAdoption = clamp((1 - adoptionRatio) / 0.4, 0, 1);

  // Weighted Score
  // Weights: Email (20%), Meetings (25%), Payment (20%), Support (25%), Adoption (10%)
  const w1 = 0.2, w2 = 0.25, w3 = 0.2, w4 = 0.25, w5 = 0.1;
  
  const totalRisk = (w1 * riskEmail) + (w2 * riskMeetings) + (w3 * riskPayment) + (w4 * riskSupport) + (w5 * riskAdoption);
  
  const healthScore = Math.round(100 - (totalRisk * 100));

  let riskLevel = RiskLevel.GREEN;
  if (healthScore < 50) riskLevel = RiskLevel.RED;
  else if (healthScore < 75) riskLevel = RiskLevel.YELLOW;

  const riskBreakdown: RiskBreakdown = {
    email: riskEmail,
    meetings: riskMeetings,
    payment: riskPayment,
    support: riskSupport,
    adoption: riskAdoption
  };

  return { healthScore, riskLevel, riskBreakdown };
};