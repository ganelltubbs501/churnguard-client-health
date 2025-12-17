import { ClientEvent, RiskBreakdown, RiskLevel, Segment } from '../types';

export interface ScoringWeights {
  email: number;
  meetings: number;
  payment: number;
  support: number;
  adoption: number;
}

// Segment-based weighting: Enterprise cares more about relationships (meetings), SMB about cashflow (payments)
const SEGMENT_WEIGHTS: Record<Segment, ScoringWeights> = {
  'Enterprise': { email: 0.25, meetings: 0.3, payment: 0.1, support: 0.15, adoption: 0.2 },
  'Mid-Market': { email: 0.2, meetings: 0.2, payment: 0.25, support: 0.2, adoption: 0.15 },
  'SMB': { email: 0.15, meetings: 0.1, payment: 0.4, support: 0.2, adoption: 0.15 },
};

export class ScoringEngine {
  
  private clamp(num: number, min: number, max: number) {
      return Math.min(Math.max(num, min), max);
  }

  getWeights(segment: Segment): ScoringWeights {
    return SEGMENT_WEIGHTS[segment] || SEGMENT_WEIGHTS['Mid-Market'];
  }

  calculateMetrics(events: ClientEvent[]) {
    const now = Date.now();
    const day = 86400000;
    const events14d = events.filter(e => e.timestamp > now - 14 * day);
    const events60d = events.filter(e => e.timestamp > now - 60 * day);

    // Helper filters
    const getEmails = (evs: ClientEvent[]) => evs.filter(e => e.type === 'email_response_hours');
    const getMeetings = (evs: ClientEvent[]) => evs.filter(e => e.type === 'meeting_canceled' || e.type === 'meeting_attended');
    const getPayments = (evs: ClientEvent[]) => evs.filter(e => e.type === 'payment_days_to_pay');
    const getSupport = (evs: ClientEvent[]) => evs.filter(e => e.type === 'ticket_sentiment');
    const getFeatures = (evs: ClientEvent[]) => new Set(evs.filter(e => e.type === 'feature_used').map(e => e.meta?.feature)).size;

    // Calculations
    const avg = (arr: ClientEvent[]) => arr.length ? arr.reduce((a, b) => a + b.value, 0) / arr.length : 0;
    const cancelRate = (arr: ClientEvent[]) => arr.length ? arr.filter(e => e.type === 'meeting_canceled').length / arr.length : 0;

    return {
        email14: avg(getEmails(events14d)),
        email60: avg(getEmails(events60d)) || 1,
        cancel14: cancelRate(getMeetings(events14d)),
        cancel60: cancelRate(getMeetings(events60d)),
        pay14: avg(getPayments(events14d)),
        pay60: avg(getPayments(events60d)) || 1,
        sent14: avg(getSupport(events14d)),
        feat14: getFeatures(events14d),
        feat60: getFeatures(events60d) || 1,
        totalEventsLast30d: events.filter(e => e.timestamp > now - 30 * day).length
    };
  }

  calculateRiskBreakdown(metrics: any): RiskBreakdown {
      // 1. Email Slowdown
      const emailRatio = metrics.email14 / Math.max(metrics.email60, 1);
      const riskEmail = this.clamp((emailRatio - 1) / 0.5, 0, 1);

      // 2. Meeting Cancellation
      const meetingDelta = metrics.cancel14 - metrics.cancel60;
      const riskMeetings = this.clamp(meetingDelta / 0.25, 0, 1);

      // 3. Payment Velocity
      const paymentRatio = metrics.pay14 / Math.max(metrics.pay60, 1);
      const riskPayment = this.clamp((paymentRatio - 1) / 0.4, 0, 1);

      // 4. Support Sentiment
      const riskSupport = this.clamp(metrics.sent14 < 0 ? Math.abs(metrics.sent14) : 0, 0, 1);

      // 5. Adoption Decline
      const adoptionRatio = metrics.feat14 / Math.max(metrics.feat60, 1);
      const riskAdoption = this.clamp((1 - adoptionRatio) / 0.4, 0, 1);

      return {
          email: riskEmail,
          meetings: riskMeetings,
          payment: riskPayment,
          support: riskSupport,
          adoption: riskAdoption
      };
  }

  calculateHealthScore(breakdown: RiskBreakdown, weights: ScoringWeights): number {
    const totalRisk = 
      (breakdown.email * weights.email) +
      (breakdown.meetings * weights.meetings) +
      (breakdown.payment * weights.payment) +
      (breakdown.support * weights.support) +
      (breakdown.adoption * weights.adoption);

    return Math.round(100 - (totalRisk * 100));
  }

  calculateConfidence(eventCount30d: number): number {
    // Basic heuristic: 50 events/month is "full confidence"
    return Math.min(100, Math.round((eventCount30d / 50) * 100));
  }

  generateExplanation(breakdown: RiskBreakdown, metrics: any): string {
    const risks = [
      { key: 'email', val: breakdown.email, label: 'Email Responsiveness' },
      { key: 'meetings', val: breakdown.meetings, label: 'Meeting Attendance' },
      { key: 'payment', val: breakdown.payment, label: 'Payment Velocity' },
      { key: 'support', val: breakdown.support, label: 'Support Sentiment' },
      { key: 'adoption', val: breakdown.adoption, label: 'Feature Adoption' },
    ];
    
    // Find top risk
    risks.sort((a, b) => b.val - a.val);
    const topRisk = risks[0];

    if (topRisk.val < 0.2) return "Client behavior is stable across all metrics.";

    // Logic for explanation string based on metric type
    switch (topRisk.key) {
      case 'email': return `Response time slowed to ${metrics.email14.toFixed(1)}h (vs ${metrics.email60.toFixed(1)}h baseline).`;
      case 'meetings': return `Cancellation rate increased by ${((metrics.cancel14 - metrics.cancel60) * 100).toFixed(0)}% recently.`;
      case 'payment': return `Average days to pay increased to ${metrics.pay14.toFixed(1)} days.`;
      case 'support': return `Recent support tickets show negative sentiment (${metrics.sent14.toFixed(2)}).`;
      case 'adoption': return `Active features dropped to ${metrics.feat14} (was ${metrics.feat60}).`;
      default: return "Multiple minor risk factors detected.";
    }
  }

  getRiskLevel(score: number): RiskLevel {
    if (score >= 75) return RiskLevel.GREEN;
    if (score >= 50) return RiskLevel.YELLOW;
    return RiskLevel.RED;
  }
}

export const scoringEngine = new ScoringEngine();