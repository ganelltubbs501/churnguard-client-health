// Unit tests for Scoring Engine
// To run: Use a test runner like Jest or Vitest

import { ScoringEngine, ScoringWeights } from './scoringEngine';
import { ClientEvent, RiskBreakdown } from '../types';

declare var describe: any;
declare var beforeEach: any;
declare var test: any;
declare var expect: any;

describe('ScoringEngine', () => {
    let engine: ScoringEngine;
    const mockWeights: ScoringWeights = {
        email: 0.2,
        meetings: 0.2,
        payment: 0.2,
        support: 0.2,
        adoption: 0.2
    };

    beforeEach(() => {
        engine = new ScoringEngine();
    });

    test('calculateRiskBreakdown detects email slowdown', () => {
        const metrics = {
            email14: 48, // 48 hours
            email60: 24, // 24 hours (baseline)
            cancel14: 0, cancel60: 0,
            pay14: 0, pay60: 0,
            sent14: 0, feat14: 0, feat60: 0
        };

        const breakdown = engine.calculateRiskBreakdown(metrics);
        // Ratio = 48/24 = 2.0. (2.0 - 1) / 0.5 = 2.0 -> clamped to 1.
        expect(breakdown.email).toBe(1); 
    });

    test('calculateRiskBreakdown handles null baselines gracefully', () => {
        const metrics = {
            email14: 48,
            email60: null, // No history
            cancel14: null, cancel60: null,
            pay14: null, pay60: null,
            sent14: null, feat14: 0, feat60: 0
        };

        const breakdown = engine.calculateRiskBreakdown(metrics);
        expect(breakdown.email).toBe(0); // Should not risk flag if no baseline to compare
    });

    test('calculateHealthScore normalizes for missing data', () => {
        const breakdown: RiskBreakdown = {
            email: 1.0, // High risk
            meetings: 0,
            payment: 0,
            support: 0,
            adoption: 0
        };

        // Simulate only email data being available
        const metrics = {
            email14: 10, email60: 5,
            cancel14: null, cancel60: null,
            pay14: null, pay60: null,
            sent14: null, 
            feat14: 0, feat60: 0
        };

        const score = engine.calculateHealthScore(breakdown, mockWeights, metrics);
        
        // Active weight: Email (0.2). Total active weight sum = 0.2.
        // Total Weighted Risk = 1.0 * 0.2 = 0.2.
        // Normalized Risk = 0.2 / 0.2 = 1.0 (100% Risk).
        // Score = 100 - 100 = 0.
        
        expect(score).toBe(0);
    });

    test('calculateHealthScore returns 100 if no data available', () => {
        const breakdown: RiskBreakdown = { email:0, meetings:0, payment:0, support:0, adoption:0 };
        const metrics = {
            email14: null, email60: null,
            cancel14: null, cancel60: null,
            pay14: null, pay60: null,
            sent14: null, 
            feat14: 0, feat60: 0
        };

        const score = engine.calculateHealthScore(breakdown, mockWeights, metrics);
        expect(score).toBe(100);
    });

    test('getRecommendedPlaybook selects highest risk', () => {
        const breakdown: RiskBreakdown = {
            email: 0.2,
            meetings: 0.1,
            payment: 0.9, // Highest
            support: 0.5,
            adoption: 0.1
        };
        const playbook = engine.getRecommendedPlaybook(breakdown);
        expect(playbook).toBe('Billing Friction Check');
    });
});