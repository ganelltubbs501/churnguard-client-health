import { Client, ClientEvent, Intervention, RiskLevel } from './types';

export const INITIAL_CLIENTS: Client[] = [
  {
    id: 'c1',
    name: 'Alice Johnson',
    company: 'TechFlow Inc.',
    segment: 'Enterprise',
    healthScore: 88,
    confidenceScore: 92,
    scoreExplanation: "Strong adoption and meeting attendance offset slight payment delays.",
    scoreDrivers: ['Adoption +5%', 'Meetings Stable'],
    riskLevel: RiskLevel.GREEN,
    lastScoreAt: Date.now(),
    riskBreakdown: { email: 0.1, meetings: 0, payment: 0.05, support: 0, adoption: 0.1 },
    scoreHistory: Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 86400000).toISOString().split('T')[0],
      score: 85 + Math.random() * 5
    }))
  },
  {
    id: 'c2',
    name: 'Bob Smith',
    company: 'LogisticsGo',
    segment: 'Mid-Market',
    healthScore: 45,
    confidenceScore: 85,
    scoreExplanation: "Critical drop in email responsiveness and increasing meeting cancellations.",
    scoreDrivers: ['Email Response +48h', 'Cancellations +20%'],
    riskLevel: RiskLevel.RED,
    lastScoreAt: Date.now(),
    riskBreakdown: { email: 0.8, meetings: 0.6, payment: 0.2, support: 0.4, adoption: 0.9 },
    scoreHistory: Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 86400000).toISOString().split('T')[0],
      score: 70 - i // Decreasing score
    }))
  },
  {
    id: 'c3',
    name: 'Sarah Lee',
    company: 'Creative Studio',
    segment: 'SMB',
    healthScore: 62,
    confidenceScore: 45,
    scoreExplanation: "Limited data available. Recent support tickets indicate potential frustration.",
    scoreDrivers: ['Sentiment -0.6', 'Low Volume'],
    riskLevel: RiskLevel.YELLOW,
    lastScoreAt: Date.now(),
    riskBreakdown: { email: 0.2, meetings: 0.5, payment: 0.3, support: 0.1, adoption: 0.2 },
    scoreHistory: Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 86400000).toISOString().split('T')[0],
      score: 60 + Math.random() * 10
    }))
  }
];

export const INITIAL_EVENTS: ClientEvent[] = [
  // Bob Smith's recent deteriorating events
  { id: 'e1', clientId: 'c2', type: 'email_response_hours', timestamp: Date.now() - 86400000 * 2, value: 48 }, // Slow response
  { id: 'e2', clientId: 'c2', type: 'meeting_canceled', timestamp: Date.now() - 86400000 * 5, value: 1 }, // Canceled
  { id: 'e3', clientId: 'c2', type: 'ticket_sentiment', timestamp: Date.now() - 86400000 * 1, value: -0.6, meta: { text: "I'm frustrated with the billing issues." } },
  
  // Alice's good events
  { id: 'e4', clientId: 'c1', type: 'email_response_hours', timestamp: Date.now() - 86400000 * 1, value: 2 },
  { id: 'e5', clientId: 'c1', type: 'feature_used', timestamp: Date.now(), value: 1, meta: { feature: 'Advanced Reporting' } },
];

export const INITIAL_INTERVENTIONS: Intervention[] = [
  {
    id: 'i1',
    clientId: 'c2',
    reason: 'High meeting cancellation rate',
    playbook: 'Executive Alignment',
    generatedMessage: 'Hi Bob, I noticed we missed our last few syncs. I wanted to ensure you are getting everything you need from the platform. Can we jump on a quick 10-min call?',
    status: 'pending',
    createdAt: Date.now() - 86400000 * 3
  }
];