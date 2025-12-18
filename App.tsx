import React, { useState, useEffect, useMemo } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingSpinner } from './components/Common/LoadingSpinner';
import { ErrorMessage } from './components/Common/ErrorMessage';
import { ClientList } from './components/Dashboard/ClientList';
import { ClientDetail } from './components/DetailView/ClientDetail';

import { useClients } from './hooks/useClients';
import { useGeminiAnalysis } from './hooks/useGeminiAnalysis';
import { clientService } from './services/api';
import { scoringEngine } from './services/scoringEngine';
import { ClientEvent, EventType, Intervention } from './types';
import { INITIAL_EVENTS, INITIAL_INTERVENTIONS } from './constants';
import { Info } from 'lucide-react';

export default function App() {
  const { clients, loading, error, refetch, updateClient } = useClients();
  const { analyzeTextSentiment } = useGeminiAnalysis();
  
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [events, setEvents] = useState<ClientEvent[]>(INITIAL_EVENTS);
  const [interventions, setInterventions] = useState<Intervention[]>(INITIAL_INTERVENTIONS);
  const [isLiveMode, setIsLiveMode] = useState(false);

  // Default Selection
  useEffect(() => {
    if (clients.length > 0 && !selectedClientId) {
      setSelectedClientId(clients[0].id);
    }
  }, [clients, selectedClientId]);

  const selectedClient = useMemo(() => 
    clients.find(c => c.id === selectedClientId),
    [clients, selectedClientId]
  );

  const clientEvents = useMemo(() => 
    events
      .filter(e => e.clientId === selectedClientId)
      .sort((a, b) => b.timestamp - a.timestamp),
    [events, selectedClientId]
  );

  const clientInterventions = useMemo(() =>
    interventions
      .filter(i => i.clientId === selectedClientId)
      .sort((a, b) => b.createdAt - a.createdAt),
    [interventions, selectedClientId]
  );

  // Live Data Simulation
  useEffect(() => {
    if (!isLiveMode || clients.length === 0) return;

    const interval = setInterval(() => {
        const clientIndex = Math.floor(Math.random() * clients.length);
        const targetClient = clients[clientIndex];

        // Generate Random Event
        const eventTypes: EventType[] = [
          'email_response_hours', 'feature_used', 'meeting_attended', 
          'meeting_canceled', 'payment_days_to_pay', 'ticket_sentiment'
        ];
        const type = eventTypes[Math.floor(Math.random() * eventTypes.length)];

        let value = 0;
        let meta: Record<string, any> = { source: 'Live Stream' };

        switch (type) {
          case 'email_response_hours': value = Math.random() > 0.8 ? 24 + Math.random() * 48 : Math.random() * 4; break;
          case 'feature_used': value = 1; meta.feature = 'Dashboard'; break;
          case 'meeting_attended':
          case 'meeting_canceled': value = 1; break;
          case 'payment_days_to_pay': value = 10 + Math.random() * 25; break;
          case 'ticket_sentiment': value = (Math.random() * 1.5) - 0.5; break;
        }

        const newEvent: ClientEvent = {
          id: `live-${Date.now()}`,
          clientId: targetClient.id,
          type,
          timestamp: Date.now(),
          value,
          meta
        };

        setEvents(prev => [...prev, newEvent]);

        // Recalculate Score with new Robust Engine
        const allClientEvents = [...events, newEvent].filter(e => e.clientId === targetClient.id);
        const metrics = scoringEngine.calculateMetrics(allClientEvents);
        const breakdown = scoringEngine.calculateRiskBreakdown(metrics);
        const weights = scoringEngine.getWeights(targetClient.segment);
        const score = scoringEngine.calculateHealthScore(breakdown, weights, metrics);
        const riskLevel = scoringEngine.getRiskLevel(score);
        const confidence = scoringEngine.calculateConfidence(metrics.totalEventsLast30d);
        const explanation = scoringEngine.generateExplanation(breakdown, metrics);
        const drivers = scoringEngine.calculateDrivers(metrics);

        const newHistory = [...targetClient.scoreHistory];
        if (Math.abs(targetClient.healthScore - score) > 0) {
            newHistory.push({ date: new Date().toISOString(), score });
            if (newHistory.length > 30) newHistory.shift();
        }

        updateClient({
            ...targetClient,
            healthScore: score,
            confidenceScore: confidence,
            scoreExplanation: explanation,
            scoreDrivers: drivers,
            riskLevel,
            riskBreakdown: breakdown,
            scoreHistory: newHistory,
            lastScoreAt: Date.now()
        });

    }, 2500);

    return () => clearInterval(interval);
  }, [isLiveMode, clients, events, updateClient]);

  const handleSimulateEvent = async (type: string) => {
    if (!selectedClient) return;

    let value = 1;
    let meta: Record<string, any> = {};

    if (type === 'ticket_sentiment_negative') {
        value = await analyzeTextSentiment("I am very unhappy with the recent downtime.");
        meta.text = "I am very unhappy with the recent downtime.";
    }

    const newEvent: ClientEvent = {
        id: `e-${Date.now()}`,
        clientId: selectedClient.id,
        type: type === 'ticket_sentiment_negative' ? 'ticket_sentiment' : (type === 'meeting_missed' ? 'meeting_canceled' : 'email_response_hours') as any,
        timestamp: Date.now(),
        value: type === 'meeting_missed' ? 1 : (type === 'ticket_sentiment_negative' ? value : 100),
        meta
    };

    setEvents(prev => [...prev, newEvent]);
    
    // Update Score Logic (Duplicate logic, simplified for constraints)
    const allClientEvents = [...events, newEvent].filter(e => e.clientId === selectedClient.id);
    const metrics = scoringEngine.calculateMetrics(allClientEvents);
    const breakdown = scoringEngine.calculateRiskBreakdown(metrics);
    const weights = scoringEngine.getWeights(selectedClient.segment);
    const score = scoringEngine.calculateHealthScore(breakdown, weights, metrics);
    const riskLevel = scoringEngine.getRiskLevel(score);
    const confidence = scoringEngine.calculateConfidence(metrics.totalEventsLast30d);
    const explanation = scoringEngine.generateExplanation(breakdown, metrics);
    const drivers = scoringEngine.calculateDrivers(metrics);
    
    updateClient({
        ...selectedClient,
        healthScore: score,
        confidenceScore: confidence,
        scoreExplanation: explanation,
        scoreDrivers: drivers,
        riskLevel,
        riskBreakdown: breakdown,
        lastScoreAt: Date.now()
    });
  };

  const handleSaveIntervention = (msg: string, playbook: string) => {
      if (!selectedClient) return;
      const newIntervention: Intervention = {
          id: `i-${Date.now()}`,
          clientId: selectedClient.id,
          reason: 'Manual Intervention',
          playbook,
          generatedMessage: msg,
          status: 'sent',
          createdAt: Date.now()
      };
      setInterventions(prev => [...prev, newIntervention]);
  };

  const handleOutcome = (id: string, outcome: 'positive' | 'negative') => {
      setInterventions(prev => prev.map(i => i.id === id ? { ...i, outcome } : i));
  };

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden flex-col">
        {/* Demo Mode Banner */}
        <div className="bg-brand-900 text-white text-xs py-1.5 px-4 flex items-center justify-center gap-2 shadow-md z-50">
           <Info size={14} className="text-brand-300" />
           <span className="font-medium tracking-wide">DEMO MODE: Simulated environment with synthetic event generation</span>
        </div>

        {loading ? (
           <div className="flex-1 flex items-center justify-center">
             <LoadingSpinner />
           </div>
        ) : error ? (
           <div className="flex-1 flex items-center justify-center">
             <ErrorMessage message={error} onRetry={refetch} />
           </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">
            <ClientList 
              clients={clients} 
              selectedId={selectedClientId} 
              onSelect={setSelectedClientId} 
            />
            
            <main className="flex-1 overflow-hidden">
              {selectedClient ? (
                <ClientDetail 
                  client={selectedClient}
                  events={clientEvents}
                  interventions={clientInterventions}
                  isLive={isLiveMode}
                  onToggleLive={() => setIsLiveMode(!isLiveMode)}
                  onSimulate={handleSimulateEvent}
                  onSaveIntervention={handleSaveIntervention}
                  onOutcome={handleOutcome}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400">
                  Select a client to view details
                </div>
              )}
            </main>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}