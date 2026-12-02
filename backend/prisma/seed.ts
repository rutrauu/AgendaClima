import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do banco de dados...');

  const passwordHash = await bcrypt.hash('123456', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@agendaclima.com' },
    update: {},
    create: {
      name: 'Artur Estudante',
      email: 'demo@agendaclima.com',
      passwordHash,
      defaultCity: 'São Paulo',
    },
  });

  const existingCount = await prisma.event.count({
    where: { userId: demoUser.id },
  });

  if (existingCount === 0) {
    const now = new Date();
    const addDays = (days: number, hours: number, minutes = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      d.setHours(hours, minutes, 0, 0);
      return d;
    };

    await prisma.event.createMany({
      data: [
        {
          title: 'Apresentação do Projeto Final Full Stack',
          description: 'Demonstrar arquitetura React + API REST + Prisma + Integração ViaCEP e Open-Meteo para a turma.',
          category: 'STUDY',
          priority: 'HIGH',
          status: 'PENDING',
          eventDate: addDays(1, 19, 30),
          endTime: '21:30',
          isOutdoor: false,
          cep: '01310-100',
          street: 'Avenida Paulista',
          number: '1106',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
          latitude: -23.5614,
          longitude: -46.6565,
          weatherSummary: 'Parcialmente nublado',
          weatherCode: 2,
          tempMax: 27.4,
          tempMin: 18.2,
          rainProb: 25,
          userId: demoUser.id,
        },
        {
          title: 'Treino Funcional no Parque Ibirapuera',
          description: 'Encontro com o grupo de corrida próximo ao Portão 7. Levar garrafa de água e corta-vento.',
          category: 'OUTDOOR',
          priority: 'MEDIUM',
          status: 'PENDING',
          eventDate: addDays(2, 8, 0),
          endTime: '09:30',
          isOutdoor: true,
          cep: '04094-050',
          street: 'Avenida Pedro Álvares Cabral',
          number: 'S/N',
          neighborhood: 'Vila Mariana',
          city: 'São Paulo',
          state: 'SP',
          latitude: -23.5874,
          longitude: -46.6576,
          weatherSummary: 'Pancadas de chuva leves',
          weatherCode: 80,
          tempMax: 24.0,
          tempMin: 17.5,
          rainProb: 68,
          userId: demoUser.id,
        },
        {
          title: 'Reunião de Alinhamento de Sprint',
          description: 'Revisão de backlog, definição das entregas da semana e code review dos endpoints REST.',
          category: 'WORK',
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          eventDate: addDays(0, 14, 0),
          endTime: '15:00',
          isOutdoor: false,
          cep: '80250-104',
          street: 'Rua Brigadeiro Franco',
          number: '2300',
          neighborhood: 'Centro',
          city: 'Curitiba',
          state: 'PR',
          latitude: -25.4372,
          longitude: -49.27,
          weatherSummary: 'Céu limpo',
          weatherCode: 0,
          tempMax: 23.1,
          tempMin: 13.8,
          rainProb: 10,
          userId: demoUser.id,
        },
        {
          title: 'Revisar documentação README e Deploy',
          description: 'Garantir todas as instruções claras de instalação, variáveis de ambiente e links de deploy.',
          category: 'STUDY',
          priority: 'MEDIUM',
          status: 'COMPLETED',
          eventDate: addDays(-1, 16, 0),
          endTime: '17:30',
          isOutdoor: false,
          city: 'São Paulo',
          state: 'SP',
          latitude: -23.5505,
          longitude: -46.6333,
          weatherSummary: 'Predominantemente limpo',
          weatherCode: 1,
          tempMax: 26.5,
          tempMin: 17.9,
          rainProb: 15,
          userId: demoUser.id,
        },
        {
          title: 'Feira Gastronômica ao Ar Livre',
          description: 'Almoço de sábado com amigos e visita aos estandes artesanais.',
          category: 'PERSONAL',
          priority: 'LOW',
          status: 'PENDING',
          eventDate: addDays(4, 12, 30),
          endTime: '15:30',
          isOutdoor: true,
          cep: '22410-003',
          street: 'Rua Visconde de Pirajá',
          number: '351',
          neighborhood: 'Ipanema',
          city: 'Rio de Janeiro',
          state: 'RJ',
          latitude: -22.9838,
          longitude: -43.2096,
          weatherSummary: 'Ensolarado',
          weatherCode: 0,
          tempMax: 31.2,
          tempMin: 23.4,
          rainProb: 12,
          userId: demoUser.id,
        },
      ],
    });
    console.log('Eventos de demonstração criados com sucesso!');
  } else {
    console.log('Eventos de demonstração já existem.');
  }

  console.log('Seed concluído! Login demo: demo@agendaclima.com / 123456');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
