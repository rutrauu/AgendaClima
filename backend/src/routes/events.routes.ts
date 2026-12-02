import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middlewares/auth';
import { getWeatherForecast, lookupCep } from '../services/externalApis';

const router = Router();

router.use(authenticate);

const CATEGORIES = ['WORK', 'STUDY', 'PERSONAL', 'HEALTH', 'OUTDOOR', 'MEETING'] as const;
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
const STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;

const eventBodySchema = z.object({
  title: z.string().trim().min(2, 'O título deve ter pelo menos 2 caracteres.').max(140),
  description: z.string().trim().max(2000).nullable().optional(),
  category: z.enum(CATEGORIES).default('WORK'),
  priority: z.enum(PRIORITIES).default('MEDIUM'),
  status: z.enum(STATUSES).default('PENDING'),
  eventDate: z.string().refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Data/hora do evento inválida.',
  }),
  endTime: z.string().trim().max(10).nullable().optional(),
  isOutdoor: z.boolean().default(false),

  cep: z.string().trim().max(15).nullable().optional(),
  street: z.string().trim().max(200).nullable().optional(),
  number: z.string().trim().max(30).nullable().optional(),
  complement: z.string().trim().max(120).nullable().optional(),
  neighborhood: z.string().trim().max(120).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  state: z.string().trim().max(10).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),

  weatherSummary: z.string().trim().max(120).nullable().optional(),
  weatherCode: z.number().int().nullable().optional(),
  tempMax: z.number().nullable().optional(),
  tempMin: z.number().nullable().optional(),
  rainProb: z.number().int().min(0).max(100).nullable().optional(),

  autoSyncExternal: z.boolean().optional(),
});

const statusPatchSchema = z.object({
  status: z.enum(STATUSES),
});

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const allEvents = await prisma.event.findMany({
      where: { userId },
      select: {
        id: true,
        status: true,
        eventDate: true,
        isOutdoor: true,
        rainProb: true,
        weatherCode: true,
      },
    });

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const inSevenDays = new Date(startOfToday);
    inSevenDays.setDate(inSevenDays.getDate() + 7);

    let completed = 0;
    let pending = 0;
    let upcoming7Days = 0;
    let weatherAlerts = 0;

    for (const ev of allEvents) {
      if (ev.status === 'COMPLETED') completed++;
      if (ev.status === 'PENDING' || ev.status === 'IN_PROGRESS') pending++;

      const isActive = ev.status !== 'COMPLETED' && ev.status !== 'CANCELLED';
      if (isActive && ev.eventDate >= startOfToday && ev.eventDate <= inSevenDays) {
        upcoming7Days++;
      }
      if (
        isActive &&
        ev.eventDate >= startOfToday &&
        (ev.isOutdoor || (ev.rainProb ?? 0) >= 65) &&
        ((ev.rainProb ?? 0) >= 50 || (ev.weatherCode ?? 0) >= 61)
      ) {
        weatherAlerts++;
      }
    }

    res.json({
      stats: {
        total: allEvents.length,
        completed,
        pending,
        upcoming7Days,
        weatherAlerts,
      },
    });
  } catch (error) {
    console.error('[Events Stats Error]', error);
    res.status(500).json({ error: 'Erro ao calcular estatísticas dos eventos.' });
  }
});

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { search, status, category, priority, from, to } = req.query;

    const whereClause: Record<string, unknown> = { userId };

    if (typeof status === 'string' && status !== 'ALL' && STATUSES.includes(status as (typeof STATUSES)[number])) {
      whereClause.status = status;
    }

    if (
      typeof category === 'string' &&
      category !== 'ALL' &&
      CATEGORIES.includes(category as (typeof CATEGORIES)[number])
    ) {
      whereClause.category = category;
    }

    if (
      typeof priority === 'string' &&
      priority !== 'ALL' &&
      PRIORITIES.includes(priority as (typeof PRIORITIES)[number])
    ) {
      whereClause.priority = priority;
    }

    if (typeof from === 'string' || typeof to === 'string') {
      const dateFilter: Record<string, Date> = {};
      if (typeof from === 'string' && !Number.isNaN(new Date(from).getTime())) {
        dateFilter.gte = new Date(from);
      }
      if (typeof to === 'string' && !Number.isNaN(new Date(to).getTime())) {
        dateFilter.lte = new Date(to);
      }
      if (Object.keys(dateFilter).length > 0) {
        whereClause.eventDate = dateFilter;
      }
    }

    let events = await prisma.event.findMany({
      where: whereClause,
      orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
    });

    if (typeof search === 'string' && search.trim().length > 0) {
      const term = search.trim().toLowerCase();
      events = events.filter(
        (ev) =>
          ev.title.toLowerCase().includes(term) ||
          (ev.description && ev.description.toLowerCase().includes(term)) ||
          (ev.city && ev.city.toLowerCase().includes(term)) ||
          (ev.street && ev.street.toLowerCase().includes(term)) ||
          (ev.neighborhood && ev.neighborhood.toLowerCase().includes(term))
      );
    }

    res.json({ events });
  } catch (error) {
    console.error('[Events List Error]', error);
    res.status(500).json({ error: 'Erro ao listar eventos e tarefas.' });
  }
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const event = await prisma.event.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.userId,
      },
    });

    if (!event) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    res.json({ event });
  } catch (error) {
    console.error('[Events Get Error]', error);
    res.status(500).json({ error: 'Erro ao consultar detalhes do evento.' });
  }
});

async function enrichEventExternalData(data: z.infer<typeof eventBodySchema>) {
  let {
    cep,
    street,
    complement,
    neighborhood,
    city,
    state,
    latitude,
    longitude,
    weatherSummary,
    weatherCode,
    tempMax,
    tempMin,
    rainProb,
  } = data;

  const shouldSync = data.autoSyncExternal !== false;

  if (shouldSync && cep && (!city || latitude == null || longitude == null)) {
    try {
      const cepInfo = await lookupCep(cep);
      cep = cepInfo.cep;
      street = street || cepInfo.street;
      complement = complement || cepInfo.complement;
      neighborhood = neighborhood || cepInfo.neighborhood;
      city = city || cepInfo.city;
      state = state || cepInfo.state;
      latitude = latitude ?? cepInfo.latitude;
      longitude = longitude ?? cepInfo.longitude;
    } catch {
      // Mantém os campos informados manualmente caso ViaCEP não responda
    }
  }

  if (shouldSync && latitude != null && longitude != null && weatherSummary == null) {
    try {
      const forecast = await getWeatherForecast(latitude, longitude, data.eventDate);
      weatherSummary = forecast.weatherSummary;
      weatherCode = forecast.weatherCode;
      tempMax = forecast.tempMax;
      tempMin = forecast.tempMin;
      rainProb = forecast.rainProb;
    } catch {
      // Mantém evento sem clima caso Open-Meteo esteja indisponível
    }
  }

  return {
    cep: cep ?? null,
    street: street ?? null,
    complement: complement ?? null,
    neighborhood: neighborhood ?? null,
    city: city ?? null,
    state: state ?? null,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    weatherSummary: weatherSummary ?? null,
    weatherCode: weatherCode ?? null,
    tempMax: tempMax ?? null,
    tempMin: tempMin ?? null,
    rainProb: rainProb ?? null,
  };
}

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = eventBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados inválidos para criação do evento.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const enriched = await enrichEventExternalData(parsed.data);

    const event = await prisma.event.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: parsed.data.status,
        eventDate: new Date(parsed.data.eventDate),
        endTime: parsed.data.endTime ?? null,
        isOutdoor: parsed.data.isOutdoor,
        number: parsed.data.number ?? null,
        ...enriched,
        userId: req.user!.userId,
      },
    });

    res.status(201).json({ event });
  } catch (error) {
    console.error('[Events Create Error]', error);
    res.status(500).json({ error: 'Erro ao cadastrar evento.' });
  }
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.event.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    const parsed = eventBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Dados inválidos para atualização.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const enriched = await enrichEventExternalData(parsed.data);

    const event = await prisma.event.update({
      where: { id: existing.id },
      data: {
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: parsed.data.status,
        eventDate: new Date(parsed.data.eventDate),
        endTime: parsed.data.endTime ?? null,
        isOutdoor: parsed.data.isOutdoor,
        number: parsed.data.number ?? null,
        ...enriched,
      },
    });

    res.json({ event });
  } catch (error) {
    console.error('[Events Update Error]', error);
    res.status(500).json({ error: 'Erro ao atualizar evento.' });
  }
});

router.patch('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.event.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    const parsed = statusPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const event = await prisma.event.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
    });

    res.json({ event });
  } catch (error) {
    console.error('[Events Patch Status Error]', error);
    res.status(500).json({ error: 'Erro ao atualizar status do evento.' });
  }
});

router.post('/:id/refresh-weather', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.event.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    if (existing.latitude == null || existing.longitude == null) {
      res.status(400).json({
        error: 'Este evento não possui coordenadas geográficas para consulta climática.',
      });
      return;
    }

    const forecast = await getWeatherForecast(
      existing.latitude,
      existing.longitude,
      existing.eventDate.toISOString()
    );

    const event = await prisma.event.update({
      where: { id: existing.id },
      data: {
        weatherSummary: forecast.weatherSummary,
        weatherCode: forecast.weatherCode,
        tempMax: forecast.tempMax,
        tempMin: forecast.tempMin,
        rainProb: forecast.rainProb,
      },
    });

    res.json({ event, forecast });
  } catch (error) {
    console.error('[Events Refresh Weather Error]', error);
    res.status(502).json({
      error: error instanceof Error ? error.message : 'Erro ao atualizar previsão climática.',
    });
  }
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.event.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Evento não encontrado.' });
      return;
    }

    await prisma.event.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (error) {
    console.error('[Events Delete Error]', error);
    res.status(500).json({ error: 'Erro ao excluir evento.' });
  }
});

export default router;
