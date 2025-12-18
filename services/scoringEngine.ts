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

    // Calculations: Return null if no data to support the metric
    const avg = (arr: ClientEvent[]) => arr.length ? arr.reduce((a, b) => a + b.value, 0) / arr.length : null;
    const cancelRate = (arr: ClientEvent[]) => arr.length ? arr.filter(e => e.type === 'meeting_canceled').length / arr.length : null;

    // Metrics for 14d and 60d (baseline)
    // Note: If 60d is missing, we can't calculate trend risks safely.
    return {
        email14: avg(getEmails(events14d)),
        email60: avg(getEmails(events60d)),
        
        cancel14: cancelRate(getMeetings(events14d)),
        cancel60: cancelRate(getMeetings(events60d)),
        
        pay14: avg(getPayments(events14d)),
        pay60: avg(getPayments(events60d)),
        
        sent14: avg(getSupport(events14d)),
        
        feat14: getFeatures(events14d),
        feat60: getFeatures(events60d), // Count returns 0 if empty, which is valid for features
        
        totalEventsLast30d: events.filter(e => e.timestamp > now - 30 * day).length
    };
  }

  calculateRiskBreakdown(metrics: any): RiskBreakdown {
      // 1. Email Slowdown
      let riskEmail = 0;
      if (metrics.email14 !== null && metrics.email60 !== null && metrics.email60 > 0) {
          const emailRatio = metrics.email14 / metrics.email60;
          riskEmail = this.clamp((emailRatio - 1) / 0.5, 0, 1);
      }

      // 2. Meeting Cancellation
      let riskMeetings = 0;
      if (metrics.cancel14 !== null && metrics.cancel60 !== null) {
          const meetingDelta = metrics.cancel14 - metrics.cancel60;
          riskMeetings = this.clamp(meetingDelta / 0.25, 0, 1);
      }

      // 3. Payment Velocity
      let riskPayment = 0;
      if (metrics.pay14 !== null && metrics.pay60 !== null && metrics.pay60 > 0) {
          const paymentRatio = metrics.pay14 / metrics.pay60;
          riskPayment = this.clamp((paymentRatio - 1) / 0.4, 0, 1);
      }

      // 4. Support Sentiment
      let riskSupport = 0;
      if (metrics.sent14 !== null) {
          // Sentiment is -1 to 1. Negative is bad.
          riskSupport = this.clamp(metrics.sent14 < 0 ? Math.abs(metrics.sent14) : 0, 0, 1);
      }

      // 5. Adoption Decline
      let riskAdoption = 0;
      if (metrics.feat60 > 0) {
          // If feat14 is 0 and feat60 was > 0, risk is high.
          const adoptionRatio = metrics.feat14 / metrics.feat60;
          riskAdoption = this.clamp((1 - adoptionRatio) / 0.4, 0, 1);
      } else if (metrics.feat14 === 0) {
          // If both are 0, technically no decline, but low adoption might be a risk? 
          // For churn prediction, we focus on *change*. If never used features, risk is handled by onboarding logic, not churn logic usually.
          riskAdoption = 0; 
      }

      return {
          email: riskEmail,
          meetings: riskMeetings,
          payment: riskPayment,
          support: riskSupport,
          adoption: riskAdoption
      };
  }

  calculateHealthScore(breakdown: RiskBreakdown, weights: ScoringWeights, metrics: any): number {
    // Determine which metrics are valid to normalize weights dynamically
    const sufficiency = {
        email: metrics.email14 !== null && metrics.email60 !== null,
        meetings: metrics.cancel14 !== null && metrics.cancel60 !== null,
        payment: metrics.pay14 !== null && metrics.pay60 !== null,
        support: metrics.sent14 !== null,
        adoption: metrics.feat60 > 0 || metrics.feat14 > 0 // At least some feature data exists
    };

    let activeWeightSum = 0;
    let totalWeightedRisk = 0;

    const keys = Object.keys(weights) as Array<keyof ScoringWeights>;
    keys.forEach(key => {
        if (sufficiency[key]) {
            activeWeightSum += weights[key];
            totalWeightedRisk += breakdown[key] * weights[key];
        }
    });

    // If no data is available, we return a neutral score (100) or could be 50. 
    // Given we have a Confidence Score elsewhere, returning 100 (No Risk Detected) is technically accurate based on available data.
    if (activeWeightSum === 0) return 100;

    // Normalize risk to 0-1 scale based on the subset of active weights
    const normalizedRisk = totalWeightedRisk / activeWeightSum;

    return Math.round(100 - (normalizedRisk * 100));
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

    if (topRisk.val < 0.2) return "Client behavior is stable across all available metrics.";

    // Logic for explanation string based on metric type
    switch (topRisk.key) {
      case 'email': 
        if (metrics.email14 === null) return "Email risk detected.";
        return `Response time slowed to ${metrics.email14.toFixed(1)}h.`;
      case 'meetings': 
        if (metrics.cancel14 === null) return "Meeting risk detected.";
        return `Cancellation rate increased by ${((metrics.cancel14 - (metrics.cancel60 || 0)) * 100).toFixed(0)}% recently.`;
      case 'payment': 
        if (metrics.pay14 === null) return "Payment risk detected.";
        return `Average days to pay increased to ${metrics.pay14.toFixed(1)} days.`;
      case 'support': 
        if (metrics.sent14 === null) return "Support risk detected.";
        return `Recent support tickets show negative sentiment (${metrics.sent14.toFixed(2)}).`;
      case 'adoption': 
        return `Active features dropped to ${metrics.feat14} (was ${metrics.feat60}).`;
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