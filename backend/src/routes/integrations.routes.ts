import { Router, Request, Response } from 'express';
import { authenticate } from '../middlewares/auth';
import { getWeatherForecast, lookupCep, searchCities } from '../services/externalApis';

const router = Router();

router.use(authenticate);

// Consulta de endereço via ViaCEP + Coordenadas via Open-Meteo Geocoding
router.get('/cep/:cep', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await lookupCep(req.params.cep);
    res.json({ address: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao consultar CEP.';
    const status = message.includes('inválido') ? 400 : message.includes('não encontrado') ? 404 : 502;
    res.status(status).json({ error: message });
  }
});

// Busca de cidades com latitude/longitude (Open-Meteo Geocoding API)
router.get('/cities', async (req: Request, res: Response): Promise<void> => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (q.trim().length < 2) {
      res.json({ cities: [] });
      return;
    }
    const cities = await searchCities(q);
    res.json({ cities });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao buscar cidades.';
    res.status(502).json({ error: message });
  }
});

// Consulta de previsão meteorológica por coordenadas e data (Open-Meteo Forecast API)
router.get('/weather', async (req: Request, res: Response): Promise<void> => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;

    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ error: 'Coordenadas geográficas (lat, lon) inválidas.' });
      return;
    }

    const forecast = await getWeatherForecast(lat, lon, date);
    res.json({ forecast });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao consultar previsão do tempo.';
    res.status(502).json({ error: message });
  }
});

export default router;
