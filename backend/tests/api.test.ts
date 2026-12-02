import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';

describe('AgendaClima API REST - Testes de Integração (Auth + CRUD + APIs Externas)', () => {
  let server: http.Server;
  let baseUrl = '';
  let authToken = '';
  let testUserId = '';
  let createdEventId = '';
  const testEmail = `teste.${Date.now()}@agendaclima.com`;

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}/api`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  it('GET /api/health deve responder status ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string };
    assert.equal(body.status, 'ok');
  });

  it('POST /api/auth/register deve cadastrar novo usuário e retornar JWT', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Usuário de Teste',
        email: testEmail,
        password: 'password123',
        defaultCity: 'Curitiba',
      }),
    });

    assert.equal(res.status, 201);
    const data = (await res.json()) as { token: string; user: { id: string; email: string } };
    assert.ok(data.token);
    assert.equal(data.user.email, testEmail);
    authToken = data.token;
    testUserId = data.user.id;
  });

  it('POST /api/auth/login deve autenticar credenciais válidas e recusar senha incorreta', async () => {
    const badRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'wrong' }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'password123' }),
    });
    assert.equal(okRes.status, 200);
    const okData = (await okRes.json()) as { token: string };
    assert.ok(okData.token);
  });

  it('GET /api/auth/me deve bloquear requisições sem token e retornar perfil autenticado', async () => {
    const unauth = await fetch(`${baseUrl}/auth/me`);
    assert.equal(unauth.status, 401);

    const auth = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(auth.status, 200);
    const data = (await auth.json()) as { user: { name: string } };
    assert.equal(data.user.name, 'Usuário de Teste');
  });

  it('GET /api/integrations/cep/01310-100 deve integrar com ViaCEP e retornar endereço real', async () => {
    const res = await fetch(`${baseUrl}/integrations/cep/01310-100`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      address: { city: string; state: string; street: string; latitude: number | null };
    };
    assert.equal(data.address.city, 'São Paulo');
    assert.equal(data.address.state, 'SP');
    assert.ok(data.address.street.toLowerCase().includes('paulista'));
  });

  it('GET /api/integrations/weather deve integrar com Open-Meteo e retornar previsão climática', async () => {
    const res = await fetch(
      `${baseUrl}/integrations/weather?lat=-23.5505&lon=-46.6333`,
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      forecast: { weatherSummary: string; tempMax: number; rainProb: number };
    };
    assert.ok(typeof data.forecast.weatherSummary === 'string');
    assert.ok(typeof data.forecast.tempMax === 'number');
    assert.ok(typeof data.forecast.rainProb === 'number');
  });

  it('CRUD completo de Eventos: Create -> Read -> Stats -> Update -> Patch Status -> Delete', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 1. CREATE
    const createRes = await fetch(`${baseUrl}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: 'Defesa do Projeto Full Stack',
        description: 'Apresentação oficial para avaliação.',
        category: 'STUDY',
        priority: 'HIGH',
        status: 'PENDING',
        eventDate: tomorrow.toISOString(),
        endTime: '21:00',
        isOutdoor: false,
        cep: '01310-100',
        number: '1000',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdData = (await createRes.json()) as {
      event: { id: string; title: string; city: string; weatherSummary: string | null };
    };
    createdEventId = createdData.event.id;
    assert.equal(createdData.event.title, 'Defesa do Projeto Full Stack');
    assert.equal(createdData.event.city, 'São Paulo');

    // 2. READ LIST & STATS
    const listRes = await fetch(`${baseUrl}/events?category=STUDY`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as { events: Array<{ id: string }> };
    assert.equal(listData.events.length, 1);

    const statsRes = await fetch(`${baseUrl}/events/stats`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(statsRes.status, 200);
    const statsData = (await statsRes.json()) as { stats: { total: number; pending: number } };
    assert.equal(statsData.stats.total, 1);
    assert.equal(statsData.stats.pending, 1);

    // 3. UPDATE (PUT)
    const updateRes = await fetch(`${baseUrl}/events/${createdEventId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: 'Defesa do Projeto Full Stack - Atualizado',
        description: 'Horário confirmado com o professor.',
        category: 'STUDY',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        eventDate: tomorrow.toISOString(),
        endTime: '21:30',
        isOutdoor: false,
        city: 'São Paulo',
        state: 'SP',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updatedData = (await updateRes.json()) as { event: { title: string; status: string } };
    assert.equal(updatedData.event.title, 'Defesa do Projeto Full Stack - Atualizado');
    assert.equal(updatedData.event.status, 'IN_PROGRESS');

    // 4. PATCH STATUS
    const patchRes = await fetch(`${baseUrl}/events/${createdEventId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    assert.equal(patchRes.status, 200);
    const patchedData = (await patchRes.json()) as { event: { status: string } };
    assert.equal(patchedData.event.status, 'COMPLETED');

    // 5. DELETE
    const delRes = await fetch(`${baseUrl}/events/${createdEventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(delRes.status, 204);

    // Confirm 404 after delete
    const getDeleted = await fetch(`${baseUrl}/events/${createdEventId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(getDeleted.status, 404);
  });
});
