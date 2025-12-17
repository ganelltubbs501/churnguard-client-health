import { Client, ClientEvent, Intervention } from '../types';
import { INITIAL_CLIENTS, INITIAL_EVENTS, INITIAL_INTERVENTIONS } from '../constants';

class ClientService {
  // Simulate network delay
  private async delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getClients(): Promise<Client[]> {
    await this.delay(500);
    return [...INITIAL_CLIENTS];
  }

  async getClientEvents(clientId: string): Promise<ClientEvent[]> {
    await this.delay(300);
    return INITIAL_EVENTS.filter(e => e.clientId === clientId).sort((a, b) => b.timestamp - a.timestamp);
  }

  async getInterventions(clientId: string): Promise<Intervention[]> {
     await this.delay(300);
     return INITIAL_INTERVENTIONS.filter(i => i.clientId === clientId).sort((a, b) => b.createdAt - a.createdAt);
  }

  async createIntervention(intervention: Intervention): Promise<Intervention> {
    await this.delay(400);
    // In a real app, we'd persist this
    return intervention;
  }
}

export const clientService = new ClientService();