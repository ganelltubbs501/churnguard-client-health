import { ClientEvent, RiskBreakdown, RiskLevel } from '../types';

export interface ScoringWeights {
  email: number;
  meetings: number;
  payment: number;
  support: number;
  adoption: number;
}

const DEFAULT_WEIGHTS: ScoringWeights = {
  email: 0.2,
  meetings: 0.25,
  payment: 0.2,
  support: 0.25,
  adoption: 0.1
};

export class ScoringEngine {
  constructor(private weights: ScoringWeights = DEFAULT_WEIGHTS) {}

  // Helper: Clamp a value between min and max
  private clamp(num: number, min: number, max: number) {
      return Math.min(Math.max(num, min), max);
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
        feat60: getFeatures(events60d) || 1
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

  calculateHealthScore(breakdown: RiskBreakdown): number {
    const totalRisk = 
      (breakdown.email * this.weights.email) +
      (breakdown.meetings * this.weights.meetings) +
      (breakdown.payment * this.weights.payment) +
      (breakdown.support * this.weights.support) +
      (breakdown.adoption * this.weights.adoption);

    return Math.round(100 - (totalRisk * 100));
  }

  getRiskLevel(score: number): RiskLevel {
    if (score >= 75) return RiskLevel.GREEN;
    if (score >= 50) return RiskLevel.YELLOW;
    return RiskLevel.RED;
  }
}

export const scoringEngine = new ScoringEngine();