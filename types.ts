export enum RiskLevel {
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  RED = 'RED',
}

export type EventType = 
  | 'payment_days_to_pay' 
  | 'email_response_hours' 
  | 'meeting_canceled' 
  | 'meeting_attended' 
  | 'ticket_sentiment' 
  | 'feature_used';

export interface ClientEvent {
  id: string;
  clientId: string;
  type: EventType;
  timestamp: number;
  value: number; // For sentiment (-1 to 1), hours, boolean (0/1), etc.
  meta?: Record<string, any>;
}

export interface RiskBreakdown {
  email: number;
  meetings: number;
  payment: number;
  support: number;
  adoption: number;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  segment: 'SMB' | 'Mid-Market' | 'Enterprise';
  healthScore: number;
  riskLevel: RiskLevel;
  riskBreakdown: RiskBreakdown;
  lastScoreAt: number;
  scoreHistory: { date: string; score: number }[];
}

export interface Intervention {
  id: string;
  clientId: string;
  reason: string;
  generatedMessage: string;
  status: 'pending' | 'sent' | 'resolved' | 'churned';
  createdAt: number;
}

export interface RiskAnalysis {
  riskLevel: 'critical' | 'at_risk' | 'healthy';
  primaryRiskFactor: string;
  secondaryRisks: string[];
  confidence: number;
  likelyCause: string;
}

export interface AppState {
  clients: Client[];
  events: ClientEvent[];
  interventions: Intervention[];
  selectedClientId: string | null;
}